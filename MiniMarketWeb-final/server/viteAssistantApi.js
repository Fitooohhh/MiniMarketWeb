import { createAssistantApi } from './assistantApi.js'
import { createImageSearchApi } from './imageSearchApi.js'

export function assistantApiPlugin(env) {
  const handler = createAssistantApi(env)
  const imageSearchHandler = createImageSearchApi(env)
  return {
    name: 'minimarket-assistant-api',
    configureServer(server) {
      server.middlewares.use('/api/assistant', handler)
      server.middlewares.use('/api/image-search', imageSearchHandler)
    },
  }
}
