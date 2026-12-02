import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'My Account' }
export default function AccountPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-8">My Account</h1>
      <div className="bg-white rounded-xl border border-zinc-200 divide-y divide-zinc-100">
        {['Profile', 'Addresses', 'Order History', 'Change Password'].map((item) => (
          <div key={item} className="flex items-center justify-between p-4 hover:bg-zinc-50 cursor-pointer">
            <span className="text-sm font-medium">{item}</span>
            <span className="text-zinc-400">→</span>
          </div>
        ))}
      </div>
    </div>
  )
}
