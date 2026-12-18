import Link from 'next/link'
export const metadata = { title: 'Contact & support' }
export default function Support() {
  const email = process.env.SUPPORT_EMAIL
  const phone = process.env.SUPPORT_PHONE
  return (
    <section className="wrap narrow content stack">
      <h1>Contact & support</h1>
      <div className="panel stack">
        <h2>Orders and delivery</h2>
        <p>
          Check your order status and carrier reference under{' '}
          <Link href="/orders">Orders & tracking</Link>. For a cancellation, contact us before
          dispatch with your order number.
        </p>
        <h2>Retailer accounts</h2>
        <p>
          Check your application status and upload a business document in{' '}
          <Link href="/account">My account</Link>.
        </p>
        <h2>Contact us</h2>
        {email && <a href={'mailto:' + email}>{email}</a>}
        {phone && <a href={'tel:' + phone}>{phone}</a>}
        {!email && !phone && <p>Contact information is currently unavailable.</p>}
      </div>
    </section>
  )
}
