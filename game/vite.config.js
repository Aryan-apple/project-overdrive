import {createReadStream, existsSync, readFileSync, statSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const gameRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)))
const originalRoot = path.resolve(gameRoot, '../original')
const originalPublic = path.join(originalRoot, 'public')
const originalFs = originalRoot.replace(/\\/g, '/')

const MIME = {
  '.bin': 'application/octet-stream',
  '.car': 'application/octet-stream',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}

const STATIC_DIRS = new Set(['models', 'plates', 'sound', 'surface'])
const norm = p => p.replace(/\\/g, '/').toLowerCase()

function originalStradaPlugin() {
  return {
    name: 'serve-original-strada',
    async resolveId(id, importer) {
      if (!importer) return null
      const cleanImporter = norm(importer.split('?')[0])
      if (!cleanImporter.startsWith(norm(originalRoot) + '/')) return null
      if (id === 'three' || id.startsWith('three/') || id === 'qrcode-generator') {
        return this.resolve(id, path.join(gameRoot, 'index.html'), {skipSelf: true})
      }
      return null
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url) return next()
        const url = new URL(req.url, 'http://127.0.0.1')
        const pathname = url.pathname

        if (pathname === '/original') {
          res.statusCode = 302
          res.setHeader('Location', '/original/' + url.search)
          res.end()
          return
        }
        if (!pathname.startsWith('/original/')) return next()

        const rel = decodeURIComponent(pathname.slice('/original/'.length))
        if (rel === '' || rel === 'index.html') {
          const indexPath = path.join(originalRoot, 'index.html')
          if (!existsSync(indexPath)) {
            res.statusCode = 404
            res.end('Original STRADA folder not found at ' + originalRoot)
            return
          }
          try {
            let html = readFileSync(indexPath, 'utf8')
            html = html
              .replace('src="/plates/2.webp"', 'src="./plates/2.webp"')
              .replace('href="./src/style.css"', `href="/@fs/${originalFs}/src/style.css"`)
              .replace('src="./src/boot.js"', `src="/@fs/${originalFs}/src/boot.js"`)
            html = await server.transformIndexHtml(pathname, html)
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(html)
          } catch (err) {
            next(err)
          }
          return
        }

        const top = rel.split('/')[0]
        if (STATIC_DIRS.has(top)) {
          const filePath = path.resolve(originalPublic, rel)
          if (!norm(filePath).startsWith(norm(originalPublic) + '/')) {
            res.statusCode = 403
            res.end('Forbidden')
            return
          }
          if (!existsSync(filePath) || !statSync(filePath).isFile()) {
            res.statusCode = 404
            res.end('Not found')
            return
          }
          const ext = path.extname(filePath).toLowerCase()
          res.statusCode = 200
          res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream')
          createReadStream(filePath).pipe(res)
          return
        }

        next()
      })
    },
  }
}

export default {
  plugins: [originalStradaPlugin()],
  server: {
    fs: {
      allow: [gameRoot, originalRoot],
    },
  },
}
