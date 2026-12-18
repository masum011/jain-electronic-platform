import { Suspense } from 'react'
import { Account } from '@/features/Account'
export const metadata = { title: 'My account' }
export default function Page() {
  return (
    <Suspense fallback="Loading…">
      <Account />
    </Suspense>
  )
}
