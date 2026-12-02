import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'About' }
export default function AboutPage() {
  return (
    <main className="max-w-3xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold">About Zerocraft</h1>
    </main>
  )
}
