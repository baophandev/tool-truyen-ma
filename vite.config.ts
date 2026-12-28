import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'
import { filmStoragePlugin } from './filmStoragePlugin.ts'
import { readyFilmsPlugin } from './readyFilmsPlugin.ts'

function raccordStoragePlugin(): Plugin {
  const raccordDir = path.resolve(__dirname, 'raccord_exports')
  const envFile = path.join(raccordDir, 'limbo_raccord_environments.json')
  const charFile = path.join(raccordDir, 'limbo_raccord_characters.json')

  const readJsonBody = (req: import('node:http').IncomingMessage): Promise<any> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = []
      req.on('data', (chunk: Buffer) => chunks.push(chunk))
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8').trim()
          resolve(raw ? JSON.parse(raw) : {})
        } catch (err) {
          reject(err)
        }
      })
      req.on('error', reject)
    })

  return {
    name: 'raccord-storage-plugin',
    configureServer(server) {
      server.middlewares.use('/api/raccord/save', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          return
        }
        try {
          const body = await readJsonBody(req)
          fs.mkdirSync(raccordDir, { recursive: true })
          const savedFiles: string[] = []
          if (Array.isArray(body?.environments)) {
            fs.writeFileSync(envFile, JSON.stringify(body.environments, null, 2), 'utf8')
            savedFiles.push('limbo_raccord_environments.json')
          }
          if (Array.isArray(body?.characters)) {
            fs.writeFileSync(charFile, JSON.stringify(body.characters, null, 2), 'utf8')
            savedFiles.push('limbo_raccord_characters.json')
          }
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, directory: raccordDir, files: savedFiles }))
        } catch (err: any) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Failed to save raccord files' }))
        }
      })

      server.middlewares.use('/api/raccord/reset', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          return
        }
        try {
          const body = await readJsonBody(req)
          const target = body?.target || 'all'
          const deletedFiles: string[] = []
          if ((target === 'all' || target === 'environments') && fs.existsSync(envFile)) {
            fs.unlinkSync(envFile)
            deletedFiles.push('limbo_raccord_environments.json')
          }
          if ((target === 'all' || target === 'characters') && fs.existsSync(charFile)) {
            fs.unlinkSync(charFile)
            deletedFiles.push('limbo_raccord_characters.json')
          }
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, directory: raccordDir, deletedFiles }))
        } catch (err: any) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Failed to delete raccord files' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  // Bộ nhận giọng chỉ được nạp khi bấm "Tải 1 Audio Chung". Không chuẩn bị trước thì Vite gặp nó giữa chừng,
  // tự tải lại trang và mất hết cảnh đang làm.
  optimizeDeps: { include: ['@huggingface/transformers'] },
  plugins: [
    tailwindcss(),
    react(),
    raccordStoragePlugin(),
    filmStoragePlugin(__dirname),
    readyFilmsPlugin(__dirname)
  ],
  server: {
    watch: {
      ignored: ["**/public/sfx/**", "**/raccord_exports/**", "**/kho-phim/**", "**/json/**", "**/kich-ban/**"],
    },
  },
})
