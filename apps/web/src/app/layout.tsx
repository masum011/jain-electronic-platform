import type { Metadata } from 'next'
import { Suspense } from 'react'
import Link from 'next/link'
import { Header, Providers } from '@/features/Header'
import './globals.css'
export const metadata: Metadata = {
  title: {
    default: 'Jain Electronics | boAt audio & accessories',
    template: '%s | Jain Electronics',
  },
  description:
    'Shop boAt earbuds, headphones, speakers and charging accessories. Retail and wholesale orders from Jain Electronics.',
  icons: { icon: '/favicon.svg' },
}
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <Providers>
          <Suspense fallback={<div className="top bar" />}>
            <Header />
          </Suspense>
          <main>{children}</main>
          <footer>
            <div className="wrap row justify-between">
              <strong>Jain Electronics</strong>
              <div className="row">
                <Link prefetch={false} href="/orders">Track orders</Link>
                <Link prefetch={false} href="/retailer">Retailers</Link>
                <Link prefetch={false} href="/support">Contact & support</Link>
              </div>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  )
}
