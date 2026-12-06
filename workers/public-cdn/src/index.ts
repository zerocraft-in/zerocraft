export interface Env {
  MEDIA_BUCKET: R2Bucket
}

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
    headers.set('access-control-allow-origin', '*')
    headers.set('x-content-type-options', 'nosniff')

    return new Response(object.body, { headers })
  },
}
