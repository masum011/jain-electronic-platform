'use client'
import Link from 'next/link'
import { useMe } from './api'
export function Private({ children, path }: { children: React.ReactNode; path: string }) {
  const { data, isPending, error } = useMe()
  if (isPending) return <p className="wrap content">Checking account…</p>
  if (!data)
    return (
      <section className="wrap content narrow stack">
        <h1>Sign in to continue</h1>
        {error && <p role="alert">{error.message}</p>}
        <Link href={'/account?next=/' + path}>Sign in</Link>
        <Link href="/shop">Continue shopping</Link>
      </section>
    )
  return children
}
