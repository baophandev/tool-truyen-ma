import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'

function saveRaccoPlugin(): Plugin {
  return {
    name: 'save-racco-plugin',
    configureServer(server) {
      server.middlewares.use('/api/save-racco', (req, res, next) => {
        if (req.method !== 'POST') {
          return next()
        }
        let body = ''
        req.on('data', (chunk) => {
          body += chunk.toString()
        })
        req.on('end', () => {
          try {
            const payload = JSON.parse(body || '{}')
            const raccoDir = path.resolve(process.cwd(), 'racco')
            fs.mkdirSync(raccoDir, { recursive: true })

            const updatedAt = new Date().toISOString()
            const actorsFile = path.join(raccoDir, 'rac_co_dien_vien.json')
            const envsFile = path.join(raccoDir, 'rac_co_boi_canh.json')

            fs.writeFileSync(
              actorsFile,
              JSON.stringify(
                {
                  culturalTheme: payload.culturalTheme || '',
                  summary: payload.summary || '',
                  updatedAt,
                  characters: Array.isArray(payload.characters) ? payload.characters : [],
                },
                null,
                2
              ),
              'utf-8'
            )

            fs.writeFileSync(
              envsFile,
              JSON.stringify(
                {
                  culturalTheme: payload.culturalTheme || '',
                  summary: payload.summary || '',
                  updatedAt,
                  environments: Array.isArray(payload.environments) ? payload.environments : [],
                },
                null,
                2
              ),
              'utf-8'
            )

            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({
                ok: true,
                files: [
                  'racco/rac_co_dien_vien.json',
                  'racco/rac_co_boi_canh.json',
                ],
              })
            )
          } catch (err: any) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ ok: false, error: err?.message || 'Failed to save racco files' }))
          }
        })
      })

      server.middlewares.use('/api/delete-racco', (req, res, next) => {
        if (req.method !== 'POST' && req.method !== 'DELETE') {
          return next()
        }
        try {
          const raccoDir = path.resolve(process.cwd(), 'racco')
          const actorsFile = path.join(raccoDir, 'rac_co_dien_vien.json')
          const envsFile = path.join(raccoDir, 'rac_co_boi_canh.json')
          const deleted: string[] = []

          if (fs.existsSync(actorsFile)) {
            fs.unlinkSync(actorsFile)
            deleted.push('racco/rac_co_dien_vien.json')
          }
          if (fs.existsSync(envsFile)) {
            fs.unlinkSync(envsFile)
            deleted.push('racco/rac_co_boi_canh.json')
          }

          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: true, deleted }))
        } catch (err: any) {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ ok: false, error: err?.message || 'Failed to delete racco files' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    tailwindcss(),
    react(),
    saveRaccoPlugin()
  ],
})
