import { createClient } from '@supabase/supabase-js'

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_VISION_MODEL = 'qwen/qwen3.8-27b'
const MAX_IMAGE_CHARS = 8_000_000
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

const normalize = (value = '') => value
  .toString()
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()

const sendJson = (response, status, payload) => {
  response.statusCode = status
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.end(JSON.stringify(payload))
}

const readRequestBody = async (request) => {
  let body = ''
  for await (const chunk of request) body += chunk
  return body ? JSON.parse(body) : {}
}

const createSupabase = (env) => {
  const url = env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const key = env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Faltan SUPABASE_URL y SUPABASE_ANON_KEY')
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

const parseVisionResult = (content) => {
  const raw = String(content || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  const start = raw.indexOf('{')
  const end = raw.lastIndexOf('}')
  if (start < 0 || end < start) return { search_text: raw, matches: [] }
  try {
    const parsed = JSON.parse(raw.slice(start, end + 1))
    return {
      search_text: String(parsed.search_text || parsed.producto_identificado || '').slice(0, 160),
      matches: Array.isArray(parsed.matches) ? parsed.matches : [],
    }
  } catch {
    return { search_text: raw.slice(0, 160), matches: [] }
  }
}

const fallbackMatches = (products, searchText) => {
  const tokens = normalize(searchText).split(/\s+/).filter((token) => token.length >= 3)
  if (!tokens.length) return []
  return products
    .map((product) => {
      const haystack = normalize(`${product.nombre} ${product.codigo} ${product.categoria}`)
      const score = tokens.reduce((total, token) => total + (haystack.includes(token) ? 1 : 0), 0)
      return { product, score }
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(({ product, score }) => ({ id_producto: product.id_producto, confianza: Math.min(0.95, 0.45 + score * 0.12), motivo: 'Coincidencia por descripción visual' }))
}

export function createImageSearchApi(env = process.env) {
  return async (request, response) => {
    if (request.method !== 'POST') return sendJson(response, 405, { error: 'Método no permitido' })

    try {
      const body = await readRequestBody(request)
      const image = typeof body.image === 'string' ? body.image : ''
      if (!image.startsWith('data:') || image.length > MAX_IMAGE_CHARS) {
        return sendJson(response, 400, { error: 'La imagen no es válida o es demasiado grande' })
      }

      const imageMatch = image.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/)
      const mimeType = imageMatch?.[1]
      if (!mimeType || !ALLOWED_IMAGE_TYPES.has(mimeType)) {
        return sendJson(response, 400, { error: 'Usa una imagen JPG, PNG o WEBP' })
      }

      const groqKey = env.GROQ_API_KEY
      if (!groqKey) return sendJson(response, 503, { error: 'Falta configurar GROQ_API_KEY en el servidor' })

      const supabase = createSupabase(env)
      const { data: products, error } = await supabase
        .from('producto')
        .select('id_producto, codigo, nombre, categoria, precio, stock, fecha_vencimiento, imagen_url')
        .order('nombre')

      if (error) throw error

      const catalog = (products || []).map((product) => ({
        id_producto: product.id_producto,
        codigo: product.codigo,
        nombre: product.nombre,
        categoria: product.categoria,
      }))

      const groqResponse = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL,
          temperature: 0,
          max_tokens: 500,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content: 'Eres un buscador visual de productos de un minimarket. Devuelve únicamente JSON válido con esta forma: {"search_text":"producto identificado","matches":[{"id_producto":123,"confianza":0.0,"motivo":"breve explicación"}]}. Selecciona solo IDs que existan en el catálogo recibido. Si no hay coincidencias, devuelve matches vacío. No inventes IDs.',
            },
            {
              role: 'user',
              content: [
                { type: 'text', text: `CATÁLOGO DISPONIBLE:\n${JSON.stringify(catalog)}\n\nIdentifica el producto de la imagen y devuelve hasta 5 coincidencias.` },
                { type: 'image_url', image_url: { url: image } },
              ],
            },
          ],
        }),
      })

      const result = await groqResponse.json().catch(() => ({}))
      if (!groqResponse.ok) {
        console.error('[image-search] Groq respondió con error:', groqResponse.status, result)
        if (groqResponse.status === 429) return sendJson(response, 429, { error: 'La IA alcanzó el límite temporal gratuito. Intenta nuevamente en unos segundos.' })
        return sendJson(response, 502, { error: 'La IA visual no pudo analizar la imagen' })
      }

      const vision = parseVisionResult(result.choices?.[0]?.message?.content)
      const productMap = new Map((products || []).map((product) => [String(product.id_producto), product]))
      const validMatches = vision.matches
        .map((match) => ({ ...match, product: productMap.get(String(match.id_producto)) }))
        .filter((match) => match.product)
        .slice(0, 5)

      const matches = validMatches.length > 0
        ? validMatches
        : fallbackMatches(products || [], vision.search_text).map((match) => ({ ...match, product: productMap.get(String(match.id_producto)) }))

      return sendJson(response, 200, {
        search_text: vision.search_text,
        matches: matches.map(({ product, confianza, motivo }) => ({
          ...product,
          confianza: Number(confianza || 0),
          motivo: motivo || 'Producto similar al de la imagen',
        })),
        model: result.model || env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL,
      })
    } catch (error) {
      console.error('[image-search] Error:', error)
      return sendJson(response, 500, { error: 'No se pudo realizar la búsqueda por imagen' })
    }
  }
}
