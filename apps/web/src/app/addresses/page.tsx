import { Private } from '@/features/Private'
import { Addresses } from '@/features/Addresses'
export const metadata = { title: 'Delivery addresses', robots: { index: false } }
export default function Page() {
  return (
    <Private path="addresses">
      <section className="wrap narrow content stack">
        <h1>Delivery addresses</h1>
        <Addresses />
      </section>
    </Private>
  )
}
