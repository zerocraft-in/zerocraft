import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'My Orders' }
export default function OrdersPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">My Orders</h1>
      <div className="bg-white rounded-xl border border-zinc-200 p-8 text-center text-zinc-400">
        No orders yet. <a href="/products" className="text-zinc-900 font-medium">Start shopping!</a>
      </div>
    </div>
  )
}
