import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: { default: 'Zerocraft Studio', template: '%s | Zerocraft' },
  description: 'Creative services, branding, posters, merchandise and custom products. Everything Starts at Zero.',
  metadataBase: new URL('https://zerocraft.in'),
  openGraph: {
    siteName: 'Zerocraft Studio',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  )
}
