import Anthropic from '@anthropic-ai/sdk'

let _client: Anthropic | null = null

export function getAIClient(): Anthropic {
  if (!_client) {
    _client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    })
  }
  return _client
}

export async function generateText(prompt: string, system?: string): Promise<string> {
  const client = getAIClient()
  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: system ?? 'You are a helpful assistant for Zerocraft business platform.',
    messages: [{ role: 'user', content: prompt }],
  })
  const block = message.content[0]
  return block.type === 'text' ? block.text : ''
}

export async function streamText(
  prompt: string,
  system?: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const client = getAIClient()
  let full = ''
  const stream = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    stream: true,
    system: system ?? 'You are a helpful assistant for Zerocraft business platform.',
    messages: [{ role: 'user', content: prompt }],
  })
  for await (const event of stream) {
    if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
      full += event.delta.text
      onChunk?.(event.delta.text)
    }
  }
  return full
}
