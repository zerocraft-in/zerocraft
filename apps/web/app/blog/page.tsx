import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Blog' }
export default function BlogPage() {
  return (
    <main className="max-w-5xl mx-auto px-4 py-20">
      <h1 className="text-4xl font-bold">Blog</h1>
    </main>
  )
}
