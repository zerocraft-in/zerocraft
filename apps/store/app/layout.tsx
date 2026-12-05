import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Zerocraft Store', template: '%s | Zerocraft Store' },
  description: 'Zerocraft merchandise — posters, keychains, and custom products.',
  metadataBase: new URL('https://store.zerocraft.in'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
