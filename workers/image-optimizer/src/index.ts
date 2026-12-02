// Image optimization worker — resize + convert to WebP
export interface Env {
  MEDIA_BUCKET: R2Bucket
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const key = url.pathname.slice(1)
    const width = parseInt(url.searchParams.get('w') ?? '0')

    const object = await env.MEDIA_BUCKET.get(key)
    if (!object) return new Response('Not Found', { status: 404 })

    // TODO: Implement actual image resizing with Cloudflare Images API
    const headers = new Headers()
    object.writeHttpMetadata(headers)
    headers.set('cache-control', 'public, max-age=86400')

    return new Response(object.body, { headers })
  },
}
