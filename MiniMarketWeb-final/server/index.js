import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'node:http'
import { createAssistantApi } from './assistantApi.js'
import { createImageSearchApi } from './imageSearchApi.js'

const root = resolve(fileURLToPath(new URL('../', import.meta.url)))
const dist = join(root, 'dist')
const assistantApi = createAssistantApi(process.env)
const imageSearchApi = createImageSearchApi(process.env)
const port = Number(process.env.PORT || 80)

const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
}

const serveFile = (response, filePath) => {
  response.statusCode = 200
  response.setHeader('Content-Type', mimeTypes[extname(filePath)] || 'application/octet-stream')
  createReadStream(filePath).pipe(response)
}

const server = createServer(async (request, response) => {
  if (request.url?.startsWith('/api/assistant')) return assistantApi(request, response)
  if (request.url?.startsWith('/api/image-search')) return imageSearchApi(request, response)
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.statusCode = 405
    return response.end('Method Not Allowed')
  }

  const pathname = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname)
  const requested = normalize(join(dist, pathname === '/' ? 'index.html' : pathname.slice(1)))
  const safePath = requested === dist || requested.startsWith(`${dist}${sep}`)
  const filePath = safePath && existsSync(requested) && statSync(requested).isFile()
    ? requested
    : join(dist, 'index.html')
  return serveFile(response, filePath)
})

server.listen(port, '0.0.0.0', () => {
  console.log(`MiniMarket server listening on port ${port}`)
})
