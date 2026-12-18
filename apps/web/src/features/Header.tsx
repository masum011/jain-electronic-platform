'use client'
import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronDown, Menu, Search, ShoppingBag, UserRound, X } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { categories, type CartItem } from '@jain/core'
import { useData, useMe } from './api'
export function Providers({ children }: { children: React.ReactNode }) {
  const [cache] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 30000, retry: false, refetchOnWindowFocus: true } },
      }),
  )
  return <QueryClientProvider client={cache}>{children}</QueryClientProvider>
}
export function Header() {
  const [open, set] = useState(false)
  const [shop, show] = useState(false)
  const path = usePathname()
  const me = useMe()
  const cart = useData<CartItem[]>('/cart', !!me.data)
  const count = cart.data?.reduce((n, i) => n + i.quantity, 0) ?? 0
  const close = () => {
    set(false)
    show(false)
  }
  return (
    <header
      className="top"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) close()
      }}
    >
      <div className="wrap bar">
        <button
          className="mobile"
          aria-expanded={open}
          aria-label="Menu"
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <Link prefetch={false} href="/" onClick={close}>
          <Image
            className="logo"
            src="/JE-logo.svg"
            width={138}
            height={53}
            priority
            alt="Jain Electronics"
          />
        </Link>
        <nav className={open ? 'shown' : ''}>
          <Link prefetch={false} href="/" aria-current={path === '/' ? 'page' : undefined} onClick={close}>
            Home
          </Link>
          <button aria-expanded={shop} onClick={() => show(!shop)}>
            Shop <ChevronDown size={15} />
          </button>
          {shop && (
            <div className="dropdown">
              <Link prefetch={false} href="/shop" onClick={close}>
                All products
              </Link>
              {categories.map((c) => (
                <Link prefetch={false} key={c} href={'/shop?filter=' + encodeURIComponent(c)} onClick={close}>
                  {c}
                </Link>
              ))}
            </div>
          )}
          <Link prefetch={false} href="/retailer" onClick={close}>
            Become a Retailer
          </Link>
          <Link prefetch={false} href="/support" onClick={close}>
            Support
          </Link>
        </nav>
        <form className="search" action="/shop" onSubmit={close}>
          <button aria-label="Search">
            <Search size={19} />
          </button>
          <input
            name="q"
            aria-label="Search products"
            placeholder="Search products..."
            maxLength={100}
          />
        </form>
        <Link prefetch={false} className="account" href="/account" aria-label="My account" onClick={close}>
          <UserRound strokeWidth={1.8} />
        </Link>
        <Link prefetch={false}
          className="bag"
          href="/cart"
          aria-label={'Shopping cart, ' + count + ' items'}
          onClick={close}
        >
          <ShoppingBag strokeWidth={1.8} />
          <span>{count}</span>
        </Link>
      </div>
    </header>
  )
}
