import type { Metadata } from 'next'
type Props = { params: Promise<{ id: string }> }
export const metadata: Metadata = { title: 'Order Details' }
export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-2">Order #{id}</h1>
      <p className="text-zinc-500 mb-8">Order tracking and details</p>
      <div className="bg-white rounded-xl border border-zinc-200 p-6">
        <p className="text-zinc-400">Loading order details...</p>
      </div>
    </div>
  )
}
