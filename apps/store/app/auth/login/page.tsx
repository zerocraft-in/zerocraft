import type { Metadata } from 'next'
export const metadata: Metadata = { title: 'Login' }
export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-50">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-sm border border-zinc-200 p-8">
        <h1 className="text-2xl font-bold mb-1">Sign In</h1>
        <p className="text-sm text-zinc-500 mb-6">to your Zerocraft Store account</p>
        <form className="space-y-4">
          <input type="email" placeholder="your@email.com"
            className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          <input type="password" placeholder="Password"
            className="w-full h-10 px-3 rounded-md border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900" />
          <button type="submit"
            className="w-full h-10 bg-zinc-900 text-white rounded-md text-sm font-medium hover:bg-zinc-800">
            Sign In
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-zinc-500">
          No account? <a href="/auth/register" className="text-zinc-900 font-medium">Register</a>
        </p>
      </div>
    </main>
  )
}
