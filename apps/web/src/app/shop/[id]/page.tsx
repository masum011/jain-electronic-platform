import { cache, Suspense } from 'react'
import { notFound } from 'next/navigation'
import type { Listing } from '@jain/core'
import productionOrigins from '@jain/core/production'
import { Selection } from '@/features/Selection'
const details = cache(async (id: string) => {
  if (!/^[a-f0-9-]{36}$/i.test(id)) notFound()
  const api = process.env.API_ORIGIN || process.env.NEXT_PUBLIC_API_ORIGIN ||
    (process.env.NODE_ENV === 'production' ? productionOrigins.api : 'http://127.0.0.1:4000')
  const result = await fetch(
    api + '/api/v1/products/' + id,
    { cache: 'no-store' },
  )
  if (result.status === 404) notFound()
  if (!result.ok) return null
  return (await result.json()).data as Listing
})
type Props = { params: Promise<{ id: string }> }
export async function generateMetadata({ params }: Props) {
  const p = await details((await params).id)
  return { title: p?.name ?? 'Product', description: p?.description }
}
async function Product({ params }: Props) {
  const p = await details((await params).id)
  if (!p) return <p>The product is temporarily unavailable.</p>
  return (
    <div className="wrap content split">
      <Selection product={p} />
    </div>
  )
}
export default function Detail(props: Props) {
  return (
    <Suspense fallback="Loading product…">
      <Product {...props} />
    </Suspense>
  )
}
