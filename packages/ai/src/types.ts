export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AIResponse {
  content: string
  usage?: {
    input_tokens: number
    output_tokens: number
  }
}
