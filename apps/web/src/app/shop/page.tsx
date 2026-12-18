import { Suspense } from 'react'
import { Catalogue } from '@/features/Catalogue'
export const metadata = { title: 'Shop all products' }
export default function Shop() {
  return (
    <Suspense fallback={<p>Loading catalogue…</p>}>
      <Catalogue />
    </Suspense>
  )
}
