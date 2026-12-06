export interface Env {
  MEDIA_BUCKET: R2Bucket
}

const allowedOrigins = new Set([
  'https://zerocraft.in',
  'https://www.zerocraft.in',
  'https://store.zerocraft.in',
  'https://www.store.zerocraft.in',
  'https://admin.zerocraft.in',
  'https://www.admin.zerocraft.in',
])

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const key = url.pathname.slice(1) // remove leading /

    if (!key) {
      return new Response('Not Found', { status: 404 })
    }

    // Only allow GET
    if (request.method !== 'GET') {
      return new Response('Method Not Allowed', { status: 405 })
    }

    const object = await env.MEDIA_BUCKET.get(key)

    if (!object) {
      return new Response('Not Found', { status: 404 })
    }

    const headers = new Headers()
    object.writeHttpMetadata(headers)
    headers.set('etag', object.httpEtag)
    headers.set('cache-control', 'public, max-age=31536000, immutable')
    const origin = request.headers.get('origin')
    if (origin && allowedOrigins.has(origin)) {
      headers.set('access-control-allow-origin', origin)
      headers.set('vary', 'Origin')
    }
    headers.set('x-content-type-options', 'nosniff')
    headers.set('cross-origin-resource-policy', 'cross-origin')
    headers.set('referrer-policy', 'no-referrer')

    return new Response(object.body, { headers })
  },
}
