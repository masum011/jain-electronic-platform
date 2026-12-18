import { Private } from '@/features/Private'
import { Cart } from '@/features/Cart'
export const metadata = { title: 'Checkout', robots: { index: false } }
export default function Page() {
  return (
    <Private path="checkout">
      <section className="wrap narrow content stack">
        <h1>Checkout</h1>
        <Cart checkout />
      </section>
    </Private>
  )
}
