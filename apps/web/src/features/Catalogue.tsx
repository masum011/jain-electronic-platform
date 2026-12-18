'use client'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { isWholesale, money, type Named, type Listing, type Page } from '@jain/core'
import { useData, useMe } from './api'
import { Button } from '@jain/ui/button'
import { ArrowRight, PackageOpen } from 'lucide-react'
function Cards({ items }: { items: Listing[] }) {
  return (
    <div className="cards">
      {items.map((p) => {
        const v = p.variants.reduce((a, b) => (a.price <= b.price ? a : b))
        return (
          <Link prefetch={false} href={'/shop/' + p.id} className="panel stack" key={p.id}>
            <div className="product-photo">
              {p.images[0] ? (
                <Image unoptimized src={p.images[0]} width={350} height={350} alt={p.name} />
              ) : (
                <PackageOpen size={52} />
              )}
            </div>
            <div>
              <small>
                {p.brand} · {p.category}
              </small>
              <h3>{p.name}</h3>
              <strong>
                {p.variants.length > 1 && 'From '}
                {money(v.price)}
              </strong>{' '}
              {v.mrp > v.price && <del>{money(v.mrp)}</del>}
              {!p.variants.some((x) => x.available > 0) && <p>Out of stock</p>}
            </div>
          </Link>
        )
      })}
    </div>
  )
}
export function Featured() {
  const { data } = useData<Page<Listing>>('/products?featured=true&size=4')
  if (!data?.total) return null
  return (
    <section className="wrap block-section">
      <div className="heading">
        <h2>Featured products</h2>
        <Link prefetch={false} href="/shop">
          View all <ArrowRight size={17} />
        </Link>
      </div>
      <Cards items={data.items} />
    </section>
  )
}
export function Catalogue() {
  const params = useSearchParams()
  const me = useMe()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const query = new URLSearchParams(params)
  query.set('size', '12')
  if (!query.get('brand')) query.delete('brand')
  const products = useData<Page<Listing>>('/products?' + query)
  const categories = useData<Page<Named>>('/categories?size=100&sort=name')
  const brands = useData<Page<Named>>('/brands?size=100&sort=name')
  function href(n: number) {
    const next = new URLSearchParams(query)
    next.set('page', String(n))
    return '/shop?' + next
  }
  return (
    <section className="wrap content stack">
      <h1>{params.get('filter') || 'All products'}</h1>
      {isWholesale(me.data ?? undefined) && <p>Wholesale pricing</p>}
      <form
        key={params.toString() + categories.data?.total + brands.data?.total}
        className="row filters"
        action="/shop"
      >
        <input
          name="q"
          placeholder="Search products"
          aria-label="Product name or model"
          defaultValue={params.get('q') ?? ''}
        />
        <select name="filter" defaultValue={params.get('filter') ?? ''} aria-label="Category">
          <option value="">All categories</option>
          {categories.data?.items.map((i) => (
            <option key={i.id}>{i.name}</option>
          ))}
        </select>
        <select name="brand" defaultValue={params.get('brand') ?? ''} aria-label="Brand">
          <option value="">All brands</option>
          {brands.data?.items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={params.get('sort') ?? 'newest'} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="oldest">Oldest</option>
        </select>
        <Button>Apply</Button>
        <Link prefetch={false} href="/shop">Clear</Link>
      </form>
      {products.isPending && <p>Loading products…</p>}
      {products.error && (
        <div className="panel stack">
          <p role="alert">The catalogue is currently unavailable.</p>
          <Button onClick={() => products.refetch()}>Retry</Button>
        </div>
      )}
      {products.data && (
        <>
          {products.data.total === 0 && <p>No matching products.</p>}
          <Cards items={products.data.items} />
          <div className="row">
            {page > 1 && <Link prefetch={false} href={href(page - 1)}>Previous</Link>}
            {page * 12 < products.data.total && <Link prefetch={false} href={href(page + 1)}>Next</Link>}
          </div>
        </>
      )}
    </section>
  )
}
