import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Studio' }

export default function StudioPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold">Zerocraft Studio</h1>
      <p className="mt-4 text-zinc-500">Creative services — branding, design, and digital products.</p>
    </main>
  )
}
