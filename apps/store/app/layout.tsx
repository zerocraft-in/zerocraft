import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: 'Zerocraft Store', template: '%s | Zerocraft Store' },
  description: 'Zerocraft merchandise — posters, keychains, and custom products.',
  metadataBase: new URL('https://store.zerocraft.in'),
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  )
}
