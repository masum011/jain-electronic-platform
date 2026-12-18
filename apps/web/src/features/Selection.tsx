'use client'
import Image from 'next/image'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { money, type Listing } from '@jain/core'
import { Button } from '@jain/ui/button'
import { useRouter } from 'next/navigation'
import { api, useMe, useData } from './api'
export function Selection({ product: p }: { product: Listing }) {
  const [image, setImage] = useState(0)
  const [selected, choose] = useState(0)
  const me = useMe()
  const router = useRouter()
  const cache = useQueryClient()
  const live = useData<Listing>('/products/' + p.id, !!me.data)
  const v = (me.data ? live.data : p)?.variants[selected]
  const add = useMutation({
    mutationFn: () => api('/cart', 'POST', { id: v?.id, quantity: 1 }),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['/cart'] })
      router.push('/cart')
    },
  })
  return (
    <>
      <div>
        <div className="product-photo">
          {p.images[image] && (
            <Image unoptimized width={600} height={600} src={p.images[image]} alt={p.name} />
          )}
        </div>
        <div className="row">
          {p.images.map((src, i) => (
            <button key={src} onClick={() => setImage(i)}>
              <Image unoptimized src={src} alt={'View ' + (i + 1)} width={64} height={64} />
            </button>
          ))}
        </div>
      </div>
      <section className="stack">
        <p>
          {p.brand} · {p.category}
        </p>
        <h1>{p.name}</h1>
        <p>{p.description}</p>
        <div className="row">
          {(live.data ?? p).variants.map((a, i) => (
            <Button
              key={a.id}
              variant={i === selected ? 'primary' : 'secondary'}
              onClick={() => choose(i)}
            >
              {a.name}
            </Button>
          ))}
        </div>
        {!me.isPending && !me.error && v && (
          <>
            <h2>
              {money(v.price)} {v.mrp > v.price && <del>{money(v.mrp)}</del>}
            </h2>
            <small>
              SKU {v.sku} · Model {p.model}
            </small>
            <Button
              disabled={!v.available || add.isPending}
              onClick={() => (me.data ? add.mutate() : router.push('/account?next=/shop/' + p.id))}
            >
              {!v.available ? 'Out of stock' : me.data ? 'Add to cart' : 'Sign in to add to cart'}
            </Button>
          </>
        )}
        {(add.error || live.error || me.error) && (
          <p role="alert">{(add.error || live.error || me.error)?.message}</p>
        )}
        <h3>Product details</h3>
        {Object.entries(p.specs).map(([k, val]) => (
          <div className="row justify-between" key={k}>
            <strong>{k}</strong>
            {val}
          </div>
        ))}
        <p>Warranty · {p.warranty}</p>
      </section>
    </>
  )
}
