export function orderConfirmationEmail(order: {
  orderNumber: string
  customerName: string
  total: string
  items: { name: string; qty: number; price: string }[]
}): string {
  return `
<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
  <h1 style="font-size:24px;font-weight:700;margin-bottom:8px">Order Confirmed ✅</h1>
  <p style="color:#666">Hi ${order.customerName}, your order has been placed!</p>
  <div style="background:#f4f4f5;border-radius:12px;padding:16px;margin:24px 0">
    <p style="font-weight:600">Order #${order.orderNumber}</p>
    ${order.items.map(i => `<p style="color:#666">${i.name} × ${i.qty} — ${i.price}</p>`).join('')}
    <p style="font-weight:700;border-top:1px solid #e4e4e7;padding-top:12px;margin-top:12px">Total: ${order.total}</p>
  </div>
  <p style="color:#666;font-size:14px">Thank you for shopping at Zerocraft! ⚡</p>
</div>
  `
}

export function supportTicketEmail(ticket: {
  ticketId: string
  subject: string
  customerName: string
}): string {
  return `
<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:24px">
  <h1 style="font-size:24px;font-weight:700">Support Ticket Created 🎫</h1>
  <p>Hi ${ticket.customerName}, we received your request.</p>
  <p><strong>Ticket #:</strong> ${ticket.ticketId}</p>
  <p><strong>Subject:</strong> ${ticket.subject}</p>
  <p style="color:#666;font-size:14px">We will get back to you within 24 hours.</p>
</div>
  `
}
