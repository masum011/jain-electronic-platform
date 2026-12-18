import { Private } from '@/features/Private'
import { Cart } from '@/features/Cart'
export const metadata = { title: 'Your cart', robots: { index: false } }
export default function Page() {
  return (
    <Private path="cart">
      <section className="wrap narrow content stack">
        <h1>Your cart</h1>
        <Cart />
      </section>
    </Private>
  )
}
