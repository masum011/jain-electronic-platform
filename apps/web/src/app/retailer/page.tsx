import { Suspense } from 'react'
import { Account } from '@/features/Account'
export const metadata = { title: 'Become a Retailer' }
export default function Page() {
  return (
    <Suspense fallback="Loading…">
      <Account retailer />
    </Suspense>
  )
}
