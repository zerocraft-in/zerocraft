import type { Metadata } from 'next'
import Link from 'next/link'
import { listPublicProducts } from '@zerocraft/database/commerce'

export const metadata: Metadata = { title: 'All Products' }

export default async function ProductsPage() {
  const products = await listPublicProducts()

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">All Products</h1>
      {/* Filters */}
      <div className="flex gap-3 mb-8 flex-wrap">
        {['All', 'Posters', 'Keychains', 'Custom', 'Stickers'].map((cat) => (
          <button key={cat}
            className="px-4 py-1.5 rounded-full border border-zinc-200 text-sm hover:bg-zinc-900 hover:text-white transition-colors">
            {cat}
          </button>
        ))}
      </div>
      {/* Product Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <Link href={`/products/${product.slug}`} key={product.id} className="group cursor-pointer">
            <div className="bg-zinc-100 rounded-xl aspect-square mb-3 overflow-hidden group-hover:opacity-90 transition-opacity" />
            <p className="font-medium text-sm">{product.name}</p>
            <p className="text-zinc-500 text-sm">₹{(product.price_paise / 100).toFixed(2)}</p>
          </Link>
        ))}
      </div>
      {products.length === 0 && (
        <p className="text-sm text-zinc-500">No products are available in this store yet.</p>
      )}
    </div>
  )
}
