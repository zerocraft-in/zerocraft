import { StoreHeader } from '../../components/layout/StoreHeader'
import { StoreFooter } from '../../components/layout/StoreFooter'

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <StoreHeader />
      <main className="flex-1">{children}</main>
      <StoreFooter />
    </div>
  )
}
