import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Register' }
export default function RegisterPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm border border-zinc-200 p-8">
        <h1 className="text-2xl font-bold mb-1">Create Account</h1>
        <p className="text-sm text-zinc-500 mb-6">Join Zerocraft Store</p>
        <form className="space-y-4">
          <input type="text" placeholder="Full Name"
            className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          <input type="email" placeholder="your@email.com"
            className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          <input type="password" placeholder="Password"
            className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          <button type="submit"
            className="w-full h-10 bg-zinc-900 text-white rounded-md text-sm font-medium hover:bg-zinc-800">
            Create Account
          </button>
        </form>
      </div>
    </main>
  )
}
