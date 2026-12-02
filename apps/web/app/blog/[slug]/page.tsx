import type { Metadata } from 'next'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return { title: slug }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  return (
    <main className="max-w-3xl mx-auto px-4 py-20">
      <article>
        <h1 className="text-4xl font-bold">{slug}</h1>
      </article>
    </main>
  )
}
