import { Resend } from 'resend'

let _resend: Resend | null = null

export function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY!)
  return _resend
}

export async function sendEmail({
  to,
  subject,
  html,
  from = 'Zerocraft <noreply@zerocraft.in>',
}: {
  to: string | string[]
  subject: string
  html: string
  from?: string
}) {
  const resend = getResend()
  return resend.emails.send({ from, to, subject, html })
}
