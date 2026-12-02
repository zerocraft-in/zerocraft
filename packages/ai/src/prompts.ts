// ============================================
// Zerocraft AI Prompts
// ============================================

export const SYSTEM_ADMIN = `You are Zerocraft AI, an intelligent assistant for the Zerocraft business management platform.
You help with client management, blog content, support tickets, invoices, and store operations.
Be concise, professional, and helpful. Format responses in clear, readable text.`

export const SYSTEM_STORE = `You are Zerocraft Store AI, a shopping assistant for the Zerocraft merchandise store.
Help customers find products, answer questions about orders, and suggest relevant items.
Be friendly, helpful, and conversational. Focus on products like posters, keychains, and custom items.`

export function promptDailyBrief(data: {
  openTickets: number
  pendingInvoices: number
  todayOrders: number
  lowStockProducts: number
}): string {
  return `Generate a brief daily summary for Zerocraft admin dashboard.
Data: ${JSON.stringify(data)}
Keep it under 100 words. Highlight urgent items. Use emojis sparingly.`
}

export function promptProductDescription(product: {
  name: string
  category: string
  features?: string[]
}): string {
  return `Write a compelling product description for:
Name: ${product.name}
Category: ${product.category}
Features: ${product.features?.join(', ') ?? 'not specified'}

Write 2-3 sentences. Be enthusiastic but authentic. Focus on the customer value.`
}

export function promptTicketReply(ticket: {
  subject: string
  description: string
}): string {
  return `Suggest a professional reply for this support ticket:
Subject: ${ticket.subject}
Description: ${ticket.description}

Write a helpful, empathetic response in 2-3 sentences.`
}

export function promptBlogContent(topic: string, tone: 'professional' | 'casual' = 'professional'): string {
  return `Write a blog post outline for Zerocraft Studio about: "${topic}"
Tone: ${tone}
Include: title, meta description (160 chars), 5 section headings with brief descriptions.`
}

export function promptStoreSearch(query: string): string {
  return `A customer is searching for: "${query}"
Suggest what products from Zerocraft Store (posters, keychains, custom products) might match.
Give 3 specific suggestions with brief descriptions.`
}

export function promptInvoiceDraft(data: {
  clientName: string
  projectName: string
  items: string[]
}): string {
  return `Draft invoice line items for:
Client: ${data.clientName}
Project: ${data.projectName}
Services: ${data.items.join(', ')}

Format as a professional invoice description with item names and suggested amounts in INR.`
}
