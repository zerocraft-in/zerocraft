import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Cart' }
export default function CartPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">Your Cart</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-zinc-200 p-6 text-center text-zinc-400">
            Your cart is empty. <a href="/products" className="text-zinc-900 font-medium">Shop now</a>
          </div>
        </div>
        {/* Order Summary */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4 h-fit">
          <h2 className="font-semibold">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-zinc-500">Subtotal</span><span>₹0</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Shipping</span><span>₹0</span></div>
            <div className="border-t pt-2 flex justify-between font-semibold"><span>Total</span><span>₹0</span></div>
          </div>
          <a href="/checkout"
            className="block w-full h-11 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 transition-colors text-center leading-[44px]">
            Checkout
          </a>
          {/* AI Upsell */}
          <p className="text-xs text-zinc-400 text-center">🤖 Add ₹200 more for free shipping!</p>
        </div>
      </div>
    </div>
  )
}
