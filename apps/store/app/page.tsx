export default function StoreHomePage() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="bg-zinc-900 text-white py-20 px-4 text-center">
        <h1 className="text-5xl font-bold">Zerocraft Store</h1>
        <p className="mt-4 text-zinc-400 text-lg">Posters, keychains & custom Zerocraft merch.</p>
        <a href="/products"
          className="mt-8 inline-block px-8 py-3 bg-white text-zinc-900 rounded-lg font-medium hover:bg-zinc-100 transition-colors">
          Shop Now
        </a>
      </section>

      {/* AI Search */}
      <section className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="🤖 Ask AI — 'red poster under ₹500'..."
            className="flex-1 h-12 px-4 rounded-xl border border-zinc-200 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
          />
          <button className="px-5 h-12 bg-zinc-900 text-white rounded-xl text-sm font-medium hover:bg-zinc-800">
            Search
          </button>
        </div>
      </section>

      {/* Featured Products placeholder */}
      <section className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-2xl font-bold mb-6">Featured Products</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map((i) => (
            <div key={i} className="bg-zinc-100 rounded-xl aspect-square animate-pulse" />
          ))}
        </div>
      </section>
    </main>
  )
}
