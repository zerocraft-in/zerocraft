// AI Gateway — rate limiting + caching for Claude API calls
export interface Env {
  RATE_LIMIT: string
  AI_CACHE: KVNamespace
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Rate limit by IP
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown'
    const cacheKey = `rate:${ip}:${new Date().getHours()}`

    // Simple rate limiting — in production use Cloudflare Rate Limiting
    const count = parseInt(await env.AI_CACHE.get(cacheKey) ?? '0')
    const limit = parseInt(env.RATE_LIMIT)

    if (count >= limit) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded' }), {
        status: 429,
        headers: { 'content-type': 'application/json' },
      })
    }

    await env.AI_CACHE.put(cacheKey, String(count + 1), { expirationTtl: 3600 })

    return new Response('OK', { status: 200 })
  },
}
