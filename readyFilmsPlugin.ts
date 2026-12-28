import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

/**
 * Phim có sẵn trong repo, để nạp bằng một nút. Chỉ đọc, không bao giờ ghi vào hai thư mục này.
 *   json/<phim>/tap-1-raccord.json    nhân vật, bối cảnh
 *   json/<phim>/tap-1-canh.json       các cảnh. Chia nhiều lượt thì tap-1-canh-2.json, tap-1-canh-3.json...
 *   kich-ban/<phim>/tap-1.txt         kịch bản gốc
 *   kich-ban/<phim>/00-tong-quan.md   dòng tiêu đề đầu tiên là tên phim, không bắt buộc
 */
const JSON_FILE = /^tap-(\d{1,3})-(raccord|canh)(?:-(\d{1,3}))?\.json$/
const SCRIPT_FILE = /^tap-(\d{1,3})\.txt$/

interface EpisodeFiles { raccord?: string; scenes: { order: number; file: string }[]; script?: string }

export function readyFilmsPlugin(rootDir: string): Plugin {
  const jsonRoot = path.join(rootDir, 'json')
  const scriptRoot = path.join(rootDir, 'kich-ban')

  const entries = (dir: string) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : [])
  const folders = () => [...new Set([jsonRoot, scriptRoot].flatMap((r) => entries(r).filter((d) => d.isDirectory() && !/^[._]/.test(d.name)).map((d) => d.name)))]
  const text = (file: string) => fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')

  const episodesOf = (folder: string) => {
    const found = new Map<number, EpisodeFiles>()
    const at = (n: number) => {
      const known = found.get(n) ?? { scenes: [] }
      found.set(n, known)
      return known
    }
    for (const f of entries(path.join(jsonRoot, folder))) {
      const m = f.isFile() && JSON_FILE.exec(f.name)
      if (!m) continue
      const file = path.join(jsonRoot, folder, f.name)
      if (m[2] === 'canh') at(Number(m[1])).scenes.push({ order: Number(m[3] ?? 1), file })
      else if (!m[3]) at(Number(m[1])).raccord = file
    }
    for (const f of entries(path.join(scriptRoot, folder))) {
      const m = f.isFile() && SCRIPT_FILE.exec(f.name)
      if (m) at(Number(m[1])).script = path.join(scriptRoot, folder, f.name)
    }
    for (const e of found.values()) e.scenes.sort((a, b) => a.order - b.order)
    return [...found].sort((a, b) => a[0] - b[0])
  }

  // File cảnh nặng vài trăm KB, chỉ đọc lại khi nó đổi
  const counted = new Map<string, { stamp: number; scenes: number; seconds: number }>()
  const count = (file: string) => {
    const stamp = fs.statSync(file).mtimeMs
    const known = counted.get(file)
    if (known?.stamp === stamp) return known
    const data = JSON.parse(text(file))
    const list: { duration_sec?: number }[] = Array.isArray(data) ? data : data.scenes ?? []
    const fresh = { stamp, scenes: list.length, seconds: list.reduce((n, s) => n + (s.duration_sec || 6), 0) }
    counted.set(file, fresh)
    return fresh
  }

  const summary = (folder: string) => {
    const overview = path.join(scriptRoot, folder, '00-tong-quan.md')
    return {
      folder,
      heading: fs.existsSync(overview) ? /^#\s+(.+)$/m.exec(text(overview))?.[1].trim() : undefined,
      episodes: episodesOf(folder).map(([number, e]) => {
        const base = { number, hasRaccord: Boolean(e.raccord), hasScript: Boolean(e.script) }
        try {
          const parts = e.scenes.map((s) => count(s.file))
          const title = e.raccord ? JSON.parse(text(e.raccord)).title : undefined
          return { ...base, title: typeof title === 'string' ? title.trim() : undefined, sceneCount: parts.reduce((n, p) => n + p.scenes, 0), seconds: parts.reduce((n, p) => n + p.seconds, 0) }
        } catch {
          return { ...base, sceneCount: 0, seconds: 0, broken: true }
        }
      }),
    }
  }

  const middleware = (req: IncomingMessage, res: ServerResponse) => {
    const send = (status: number, data: unknown) => {
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(data))
    }
    try {
      if (req.headers['x-kho-phim'] !== '1') return send(403, { error: 'Yêu cầu không đến từ công cụ' })
      if (req.method !== 'GET') return send(405, { error: 'Không hỗ trợ' })
      const [folder, number] = (req.url ?? '/').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent)
      if (!folder) return send(200, { films: folders().map(summary).filter((f) => f.episodes.length) })
      // Chỉ nhận đúng tên thư mục đang có, nên không lần ra ngoài được
      const files = folders().includes(folder) ? episodesOf(folder).find(([n]) => String(n) === number)?.[1] : undefined
      if (!files) return send(404, { error: 'Không tìm thấy tập phim này' })
      return send(200, { raccord: files.raccord ? text(files.raccord) : '', scenes: files.scenes.map((s) => text(s.file)), script: files.script ? text(files.script) : '' })
    } catch (err) {
      return send(500, { error: err instanceof Error ? err.message : 'Không đọc được thư mục phim' })
    }
  }

  return {
    name: 'ready-films-plugin',
    configureServer: (server) => { server.middlewares.use('/api/phim-san', middleware) },
    configurePreviewServer: (server) => { server.middlewares.use('/api/phim-san', middleware) },
  }
}
