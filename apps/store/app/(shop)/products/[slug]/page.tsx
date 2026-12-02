import type { Metadata } from 'next'
type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return { title: slug }
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Images */}
        <div className="space-y-3">
          <div className="bg-zinc-100 rounded-2xl aspect-square" />
          <div className="grid grid-cols-4 gap-2">
            {[1,2,3,4].map((i) => (
              <div key={i} className="bg-zinc-100 rounded-lg aspect-square cursor-pointer hover:ring-2 ring-zinc-900" />
            ))}
          </div>
        </div>
        {/* Details */}
        <div className="space-y-6">
          <div>
            <p className="text-sm text-zinc-500">Zerocraft Studio</p>
            <h1 className="text-3xl font-bold mt-1">{slug}</h1>
            <p className="text-2xl font-bold mt-3">₹499</p>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-medium">Size</p>
            <div className="flex gap-2">
              {['A4', 'A3', 'A2'].map((s) => (
                <button key={s} className="px-4 py-2 border rounded-lg text-sm hover:border-zinc-900">{s}</button>
              ))}
            </div>
          </div>
          <button className="w-full h-12 bg-zinc-900 text-white rounded-xl font-medium hover:bg-zinc-800 transition-colors">
            Add to Cart
          </button>
          <button className="w-full h-12 border border-zinc-200 rounded-xl font-medium hover:bg-zinc-50 transition-colors">
            Buy Now
          </button>
          {/* AI Recommend */}
          <div className="bg-zinc-50 rounded-xl p-4 text-sm text-zinc-500">
            🤖 <span className="font-medium text-zinc-900">AI Pick:</span> Customers who viewed this also liked...
          </div>
        </div>
      </div>
    </div>
  )
}
