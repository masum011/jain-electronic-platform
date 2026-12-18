import { Private } from '@/features/Private'
import { Orders } from '@/features/Orders'
export const metadata = { title: 'Orders & tracking', robots: { index: false } }
export default function Page() {
  return (
    <Private path="orders">
      <section className="wrap narrow content stack">
        <h1>Orders & tracking</h1>
        <Orders />
      </section>
    </Private>
  )
}
