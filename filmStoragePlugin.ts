import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'

/**
 * Kho phim trên ổ đĩa: mỗi phim một thư mục trong `kho-phim/`.
 *   <mã phim>/film.json   cảnh, rắc-co, kịch bản, điểm cắt giọng
 *   <mã phim>/giong/*     file giọng đọc gốc
 *   <mã phim>/hinh/*      video, ảnh của người dùng được chèn vào phim
 *   <mã phim>/video/*     phim đã xuất
 *   <mã phim>/moc/*.json  các bản người dùng giữ lại để quay về
 * Phim bị xoá trong Kho phim được dời vào `kho-phim/_da-xoa/`, tới khi người dùng dọn hẳn.
 * Xoá dự án đang mở thì xoá luôn, không giữ lại.
 */
const ID = /^[a-z0-9][a-z0-9-]{0,79}$/
/** Thư mục chứa từng loại file */
const MARKS = 'moc'
/** Mốc do công cụ tự lưu thì chỉ giữ chừng này cái gần nhất */
const AUTO_MARKS = 5
const FOLDERS: Record<string, string> = { audio: 'giong', media: 'hinh', video: 'video' }
const AUDIO_NAME = /^[a-z0-9][a-z0-9-]{0,79}(\.[a-z0-9]{1,5})?$/
// Tên file video có thể có dấu tiếng Việt, nhưng không được chứa đường dẫn hay ký tự Windows cấm
const VIDEO_NAME = /^[^\\/:*?"<>|\x00-\x1f]{1,150}\.(mp4|webm)$/

class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const readBody = async (req: IncomingMessage) => {
  const chunks: Buffer[] = []
  for await (const c of req) chunks.push(c as Buffer)
  return Buffer.concat(chunks).toString('utf8')
}

/** Ghi ra file tạm rồi mới đổi tên, để máy tắt giữa chừng thì bản cũ vẫn còn nguyên */
const writeSafely = async (file: string, write: (tmp: string) => Promise<unknown>) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}-${Date.now()}.tmp`
  try {
    await write(tmp)
    // Windows đôi khi giữ file vài phần mười giây (trình diệt virus), nên thử lại vài lần
    for (let attempt = 0; ; attempt++) {
      try {
        fs.renameSync(tmp, file)
        break
      } catch (err) {
        if (attempt >= 5) throw err
        await new Promise((r) => setTimeout(r, 80 * (attempt + 1)))
      }
    }
  } finally {
    fs.rmSync(tmp, { force: true })
  }
}

export function filmStoragePlugin(rootDir: string): Plugin {
  const root = path.join(rootDir, 'kho-phim')
  const trash = path.join(root, '_da-xoa')
  const filmFile = (id: string) => path.join(root, id, 'film.json')
  const readFilm = (id: string) => {
    if (!fs.existsSync(filmFile(id))) throw new HttpError(404, 'Không tìm thấy phim này trong kho')
    return JSON.parse(fs.readFileSync(filmFile(id), 'utf8'))
  }
  // Mỗi phim lưu lần lượt từng lần một, để hai lần lưu sát nhau không giẫm lên nhau
  const queues = new Map<string, Promise<unknown>>()
  const inTurn = <T,>(id: string, job: () => Promise<T>): Promise<T> => {
    const next = (queues.get(id) ?? Promise.resolve()).catch(() => undefined).then(job)
    queues.set(id, next)
    return next
  }

  const list = () => {
    if (!fs.existsSync(root)) return []
    return fs.readdirSync(root, { withFileTypes: true })
      .filter((d) => d.isDirectory() && ID.test(d.name) && fs.existsSync(filmFile(d.name)))
      .map((d) => {
        try {
          const f = readFilm(d.name)
          const videoDir = path.join(root, d.name, 'video')
          return {
            id: d.name,
            name: f.name,
            updatedAt: f.updatedAt,
            sceneCount: f.scenes.length,
            durationSec: f.scenes.reduce((s: number, x: { duration_sec?: number }) => s + (x.duration_sec || 6), 0),
            voicedCount: Object.keys(f.voice?.scenes ?? {}).length,
            videos: fs.existsSync(videoDir) ? fs.readdirSync(videoDir).filter((n) => VIDEO_NAME.test(n)) : [],
          }
        } catch {
          return { id: d.name, name: d.name, updatedAt: '', sceneCount: 0, durationSec: 0, voicedCount: 0, videos: [], broken: true }
        }
      })
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
  }

  type Mark = { name: string; at: string; auto?: boolean; film: { scenes: unknown[] } }
  const markFile = (id: string, mark: string) => path.join(root, id, MARKS, `${mark}.json`)
  const listMarks = (id: string) => {
    const dir = path.join(root, id, MARKS)
    if (!fs.existsSync(dir)) return []
    return fs.readdirSync(dir).filter((n) => n.endsWith('.json') && ID.test(n.slice(0, -5))).flatMap((n) => {
      try {
        const m: Mark = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'))
        return [{ id: n.slice(0, -5), name: m.name, at: m.at, sceneCount: m.film.scenes.length, auto: m.auto }]
      } catch {
        return []
      }
    }).sort((a, b) => (a.at < b.at ? 1 : -1))
  }
  /** Giữ lại bản đang có trên đĩa. File giọng và hình không bao giờ bị ghi đè nên mốc chỉ cần nhớ tên file */
  const addMark = async (id: string, name: string, auto?: boolean) => {
    const mark: Mark = { name, at: new Date().toISOString(), auto, film: readFilm(id) }
    await writeSafely(markFile(id, `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`), (tmp) => fs.promises.writeFile(tmp, JSON.stringify(mark), 'utf8'))
  }

  const trashNames = () => (fs.existsSync(trash) ? fs.readdirSync(trash, { withFileTypes: true }).filter((d) => d.isDirectory() && ID.test(d.name)).map((d) => d.name) : [])
  const listTrash = () => trashNames().map((folder) => {
    try {
      return { folder, name: String(JSON.parse(fs.readFileSync(path.join(trash, folder, 'film.json'), 'utf8')).name) }
    } catch {
      return { folder, name: folder }
    }
  })
  const purge = async (folder: string) => {
    try {
      await fs.promises.rm(path.join(trash, folder), { recursive: true, maxRetries: 5, retryDelay: 100 })
    } catch {
      throw new HttpError(500, `Chưa xoá hẳn được, có thể file trong đó đang mở ở chương trình khác. Phần còn lại nằm ở ${path.join(trash, folder)}`)
    }
  }

  const handle = async (req: IncomingMessage, res: ServerResponse) => {
    // Trang web lạ mở cùng lúc không gửi được header riêng này, nên không đụng được vào kho phim
    if (req.headers['x-kho-phim'] !== '1') throw new HttpError(403, 'Yêu cầu không đến từ công cụ')
    const json = (data: unknown) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(data))
    }
    const parts = (req.url ?? '/').split('?')[0].split('/').filter(Boolean).map(decodeURIComponent)
    const [id, kind, name] = parts
    const method = req.method ?? 'GET'

    if (!id) {
      if (method !== 'GET') throw new HttpError(405, 'Không hỗ trợ')
      return json({ folder: root, films: list(), trash: listTrash() })
    }
    // Chỉ dọn đúng những phim người dùng đã thấy tên lúc bấm đồng ý
    if (id === '_da-xoa' && !kind && method === 'DELETE') {
      const { folders } = JSON.parse(await readBody(req))
      if (!Array.isArray(folders) || !folders.every((f) => typeof f === 'string' && ID.test(f))) throw new HttpError(400, 'Danh sách phim không hợp lệ')
      const there = new Set(trashNames())
      for (const f of folders) if (there.has(f)) await purge(f)
      return json({ ok: true })
    }
    if (!ID.test(id)) throw new HttpError(400, 'Mã phim không hợp lệ')

    if (!kind) {
      if (method === 'GET') return json(readFilm(id))
      if (method === 'PUT') {
        const { film, baseRev } = JSON.parse(await readBody(req))
        if (!film || !Array.isArray(film.scenes) || typeof film.name !== 'string') throw new HttpError(400, 'Dữ liệu phim không hợp lệ')
        return json(await inTurn(id, async () => {
          const current = fs.existsSync(filmFile(id)) ? readFilm(id).rev : 0
          if (current !== baseRev) throw new HttpError(409, 'Phim này vừa được sửa ở một tab khác')
          const rev = current + 1
          await writeSafely(filmFile(id), (tmp) => fs.promises.writeFile(tmp, JSON.stringify({ ...film, id, rev }, null, 1), 'utf8'))
          return { rev }
        }))
      }
      if (method === 'DELETE') {
        return json(await inTurn(id, async () => {
          if (!fs.existsSync(path.join(root, id))) throw new HttpError(404, 'Không tìm thấy phim này trong kho')
          fs.mkdirSync(trash, { recursive: true })
          const folder = `${id}-${Date.now()}`.slice(-80).replace(/^-+/, '')
          // Dời cả thư mục trước: có file đang bị chương trình khác giữ thì dừng ở đây và phim còn nguyên
          try {
            fs.renameSync(path.join(root, id), path.join(trash, folder))
          } catch {
            throw new HttpError(500, 'Có file của phim đang mở ở chương trình khác. Hãy đóng nó rồi xoá lại')
          }
          if (new URL(req.url ?? '/', 'http://x').searchParams.get('forever') === '1') await purge(folder)
          return { ok: true }
        }))
      }
    }

    if (kind === 'copy' && method === 'POST') {
      const { newId, name: newName } = JSON.parse(await readBody(req))
      if (!ID.test(newId) || typeof newName !== 'string') throw new HttpError(400, 'Mã phim không hợp lệ')
      return json(await inTurn(id, async () => {
        const film = readFilm(id)
        const dest = path.join(root, newId)
        if (fs.existsSync(dest)) throw new HttpError(409, 'Mã phim đã có')
        for (const folder of [FOLDERS.audio, FOLDERS.media, MARKS]) {
          const from = path.join(root, id, folder)
          if (fs.existsSync(from)) fs.cpSync(from, path.join(dest, folder), { recursive: true })
        }
        await writeSafely(filmFile(newId), (tmp) => fs.promises.writeFile(tmp, JSON.stringify({ ...film, id: newId, name: newName, rev: 1, updatedAt: new Date().toISOString() }, null, 1), 'utf8'))
        return { ok: true }
      }))
    }

    if (kind === MARKS && !name) {
      if (method === 'GET') return json(listMarks(id))
      if (method === 'POST') {
        const { name: label } = JSON.parse(await readBody(req))
        if (typeof label !== 'string' || !label.trim() || label.length > 80) throw new HttpError(400, 'Tên mốc không hợp lệ')
        return json(await inTurn(id, async () => { await addMark(id, label.trim()); return { ok: true } }))
      }
    }
    if (kind === MARKS && ID.test(name ?? '')) {
      if (method === 'DELETE') {
        return json(await inTurn(id, async () => { fs.rmSync(markFile(id, name), { force: true }); return { ok: true } }))
      }
      if (method === 'POST') {
        const { baseRev } = JSON.parse(await readBody(req))
        return json(await inTurn(id, async () => {
          if (!fs.existsSync(markFile(id, name))) throw new HttpError(404, 'Không tìm thấy mốc này')
          const { film }: Mark = JSON.parse(fs.readFileSync(markFile(id, name), 'utf8'))
          const now = readFilm(id)
          if (now.rev !== baseRev) throw new HttpError(409, 'Phim này vừa được sửa ở một tab khác')
          await addMark(id, 'Trước khi quay về', true)
          for (const old of listMarks(id).filter((m) => m.auto).slice(AUTO_MARKS)) if (old.id !== name) fs.rmSync(markFile(id, old.id), { force: true })
          await writeSafely(filmFile(id), (tmp) => fs.promises.writeFile(tmp, JSON.stringify({ ...film, id, name: now.name, rev: now.rev + 1, updatedAt: new Date().toISOString() }, null, 1), 'utf8'))
          return { ok: true }
        }))
      }
    }

    if (((kind === 'audio' || kind === 'media') && AUDIO_NAME.test(name ?? '')) || (kind === 'video' && VIDEO_NAME.test(name ?? ''))) {
      const file = path.join(root, id, FOLDERS[kind], name)
      if (method === 'PUT') {
        await writeSafely(file, (tmp) => pipeline(req, fs.createWriteStream(tmp)))
        return json({ ok: true, path: file })
      }
      if (method === 'GET') {
        if (!fs.existsSync(file)) throw new HttpError(404, 'Không tìm thấy file')
        res.setHeader('Content-Type', 'application/octet-stream')
        res.setHeader('Content-Length', fs.statSync(file).size)
        return pipeline(fs.createReadStream(file), res)
      }
    }
    throw new HttpError(404, 'Không có địa chỉ này')
  }

  const middleware = (req: IncomingMessage, res: ServerResponse) => {
    handle(req, res).catch((err) => {
      if (res.headersSent) return res.destroy()
      res.statusCode = err instanceof HttpError ? err.status : 500
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ error: err?.message || 'Lỗi kho phim' }))
    })
  }

  /** Bản công cụ đang chạy: file vẽ hình nào đổi thì số này đổi, để không ghép đoạn phim xuất từ bản cũ */
  const version = (_req: IncomingMessage, res: ServerResponse) => {
    let latest = 0, count = 0
    for (const dir of ['src', 'public']) {
      const base = path.resolve(path.dirname(root), dir)
      if (!fs.existsSync(base)) continue
      for (const f of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
        if (!f.isFile() || f.name.endsWith('.test.ts')) continue
        latest = Math.max(latest, fs.statSync(path.join(f.parentPath, f.name)).mtimeMs)
        count++
      }
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ version: count ? `${Math.round(latest)}-${count}` : null }))
  }

  return {
    name: 'film-storage-plugin',
    configureServer: (server) => { server.middlewares.use('/api/films', middleware); server.middlewares.use('/api/ban-cong-cu', version) },
    configurePreviewServer: (server) => { server.middlewares.use('/api/films', middleware); server.middlewares.use('/api/ban-cong-cu', version) },
  }
}
