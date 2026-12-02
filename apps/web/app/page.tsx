export default function HomePage() {
  return (
    <main className="min-h-screen">
      {/* Hero */}
      <section className="flex flex-col items-center justify-center min-h-screen text-center px-4">
        <h1 className="text-6xl font-bold tracking-tight">
          Everything Starts at Zero.
        </h1>
        <p className="mt-6 text-xl text-zinc-500 max-w-xl">
          Zerocraft Studio — Creative services, branding, and custom products.
        </p>
        <div className="mt-10 flex gap-4">
          <a href="/studio" className="px-6 py-3 bg-zinc-900 text-white rounded-lg hover:bg-zinc-800">
            View Studio
          </a>
          <a href="https://store.zerocraft.in" className="px-6 py-3 border border-zinc-200 rounded-lg hover:bg-zinc-50">
            Shop Merch
          </a>
        </div>
      </section>
    </main>
  )
}
