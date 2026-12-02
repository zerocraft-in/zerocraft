import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Contact' }
export default function ContactPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold">Contact Us</h1>
    </main>
  )
}
