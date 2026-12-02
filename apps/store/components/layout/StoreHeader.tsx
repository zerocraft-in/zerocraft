'use client'
import Link from 'next/link'

export function StoreHeader() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="text-xl font-bold">Zerocraft ⚡</Link>
        <nav className="hidden md:flex items-center gap-6 text-sm">
          <Link href="/products" className="text-zinc-600 hover:text-zinc-900">Products</Link>
          <Link href="/orders" className="text-zinc-600 hover:text-zinc-900">Orders</Link>
          <Link href="/account" className="text-zinc-600 hover:text-zinc-900">Account</Link>
        </nav>
        <Link href="/cart"
          className="relative px-4 py-2 bg-zinc-900 text-white rounded-lg text-sm font-medium hover:bg-zinc-800">
          Cart (0)
        </Link>
      </div>
    </header>
  )
}
