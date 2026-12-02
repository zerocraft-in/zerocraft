import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Checkout' }
export default function CheckoutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">Checkout</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          {/* Contact */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
            <h2 className="font-semibold">Contact</h2>
            <input type="email" placeholder="Email" className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm" />
            <input type="tel" placeholder="Phone" className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm" />
          </div>
          {/* Shipping */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
            <h2 className="font-semibold">Shipping Address</h2>
            <input type="text" placeholder="Full Name" className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm" />
            <input type="text" placeholder="Address Line 1" className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input type="text" placeholder="City" className="h-10 px-3 rounded-md border border-zinc-200 text-sm" />
              <input type="text" placeholder="PIN Code" className="h-10 px-3 rounded-md border border-zinc-200 text-sm" />
            </div>
            <input type="text" placeholder="State" className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm" />
          </div>
          {/* Payment */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-3">
            <h2 className="font-semibold">Payment Method</h2>
            {[
              { id: 'razorpay', label: 'UPI / Card / Net Banking', sub: 'Razorpay — India' },
              { id: 'stripe', label: 'International Card', sub: 'Stripe — Global' },
              { id: 'cod', label: 'Cash on Delivery', sub: 'India only' },
              { id: 'cash', label: 'Cash (Pickup)', sub: 'Local pickup' },
            ].map((p) => (
              <label key={p.id} className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-zinc-50">
                <input type="radio" name="payment" value={p.id} />
                <div>
                  <p className="text-sm font-medium">{p.label}</p>
                  <p className="text-xs text-zinc-400">{p.sub}</p>
                </div>
              </label>
            ))}
          </div>
        </div>
        {/* Summary */}
        <div className="bg-white rounded-xl border border-zinc-200 p-6 space-y-4 h-fit">
          <h2 className="font-semibold">Order Summary</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-zinc-500">Subtotal</span><span>₹0</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Shipping</span><span>₹0</span></div>
            <div className="border-t pt-2 flex justify-between font-semibold"><span>Total</span><span>₹0</span></div>
          </div>
          <button className="w-full h-11 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800">
            Place Order
          </button>
        </div>
      </div>
    </div>
  )
}
