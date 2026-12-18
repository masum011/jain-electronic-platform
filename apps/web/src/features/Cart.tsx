'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { isWholesale, methods, money, type CartItem, type Method } from '@jain/core'
import { Button } from '@jain/ui/button'
import { api, useData, useMe } from './api'
import { Addresses } from './Addresses'
export function Cart({ checkout = false }: { checkout?: boolean }) {
  const me = useMe()
  const { data, error } = useData<CartItem[]>('/cart')
  const cache = useQueryClient()
  const update = useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      api('/cart', 'PUT', { id, quantity }),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['/cart'] }),
  })
  if (error) return <p role="alert">{error.message}</p>
  if (!data) return <p>Loading your cart…</p>
  if (!data.length)
    return (
      <p>
        Your cart is empty. <Link href="/shop">Shop products</Link>
      </p>
    )
  const allowed = me.data?.role === 'customer' || isWholesale(me.data ?? undefined)
  const valid = data.every((i) => i.quantity <= i.available)
  return (
    <div className="stack">
      {data.map((i) => (
        <article className="panel row justify-between" key={i.id}>
          <div>
            <h3>{i.name}</h3>
            <small>
              {i.sku} · {money(i.price)} × {i.quantity}
            </small>
            {i.available < i.quantity && <p role="alert">Only {i.available} available</p>}
          </div>
          {!checkout && (
            <div className="row">
              <button
                aria-label="Decrease"
                disabled={update.isPending || i.quantity <= 1}
                onClick={() => update.mutate({ id: i.id, quantity: i.quantity - 1 })}
              >
                <Minus size={17} />
              </button>
              {i.quantity}
              <button
                aria-label="Increase"
                disabled={update.isPending || i.quantity >= Math.min(999, i.available)}
                onClick={() => update.mutate({ id: i.id, quantity: i.quantity + 1 })}
              >
                <Plus size={17} />
              </button>
              <button
                aria-label="Remove"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: i.id, quantity: 0 })}
              >
                <Trash2 size={18} />
              </button>
            </div>
          )}
          <strong>{money(i.quantity * i.price)}</strong>
        </article>
      ))}
      <h2>Total {money(data.reduce((sum, i) => sum + i.price * i.quantity, 0))}</h2>
      {update.error && <p role="alert">{update.error.message}</p>}
      {!allowed ? (
        <p>Checkout requires a customer or approved retailer account.</p>
      ) : (
        valid &&
        !update.isPending &&
        (checkout ? (
          <Checkout items={data} />
        ) : (
          <Link className="btn" href="/checkout">
            Checkout
          </Link>
        ))
      )}
      <Link href={checkout ? '/cart' : '/shop'}>
        {checkout ? 'Edit cart' : 'Continue shopping'}
      </Link>
    </div>
  )
}
function Checkout({ items }: { items: CartItem[] }) {
  const [address, select] = useState('')
  const [method, choose] = useState('')
  const [key] = useState(() => crypto.randomUUID())
  const options = useData<Record<Method, string>>('/orders/methods')
  const cache = useQueryClient()
  const order = useMutation({
    mutationFn: () =>
      api<string>('/orders', 'POST', {
        address,
        method,
        key,
        items: items.map(({ id, quantity, price }) => ({ id, quantity, price })),
      }),
    onSuccess: () => location.replace('/orders'),
    onError: () => cache.invalidateQueries({ queryKey: ['/cart'] }),
  })
  return (
    <>
      <section className="panel stack">
        <h2>Delivery</h2>
        <Addresses pick={select} />
      </section>
      <section className="panel stack">
        <h2>Payment</h2>
        {options.data &&
          (Object.keys(options.data) as Method[]).map((m) => (
            <label key={m} className="row">
              <input type="radio" name="payment" onChange={() => choose(m)} />
              {methods[m]}
            </label>
          ))}
        {method && method !== 'cod' && (
          <p>
            Transfer instructions appear after placing your order. Payment is subject to manual
            verification.
          </p>
        )}
        {(order.error || options.error) && (
          <p role="alert">{(order.error || options.error)?.message}</p>
        )}
        <Button
          onClick={() => order.mutate()}
          disabled={!address || !method || order.isPending || order.isSuccess}
        >
          Place order
        </Button>
      </section>
    </>
  )
}
