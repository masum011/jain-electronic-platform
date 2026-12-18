import { useState } from 'react'
import { money, orderSteps, type Order, type Page } from '@jain/core'
import { useData } from './api'
import { Confirm, Download, Modal, Pages, Upload } from './controls'
export function Orders({ path }: { path: string }) {
  const [page, set] = useState(1)
  const { data, error } = useData<Page<Order>>(path + '&page=' + page + '&size=12')
  if (!data) return <p>{error?.message ?? 'Loading orders…'}</p>
  return (
    <div className="stack">
      {data.items.map((o) => (
        <OrderRow key={o.id} order={o} />
      ))}
      <Pages page={page} set={set} total={data.total} />
    </div>
  )
}
export function OrderRow({ order: o }: { order: Order }) {
  const file = '/files/invoices/' + o.id
  const a = o.delivery
  return (
    <article>
      <div>
        <h3>
          {a.recipient} · {money(o.total)}
        </h3>
        <small>
          {o.channel} · {o.status} · {new Date(o.created_at).toLocaleDateString()}
        </small>
      </div>
      <Modal label="Order details">
        <section className="stack">
          <div className="summary">
            <h2>Jain Electronics</h2>
            <p>
              Order {o.id} · {o.status}
            </p>
            <p>
              {a.recipient}, {a.phone}
            </p>
            <p>
              {a.street}, {a.city}, {a.state} {a.pin}
            </p>
            {o.order_items.map((i) => (
              <article key={i.sku}>
                <strong>
                  {i.name} · {i.sku}
                </strong>
                <span>
                  {i.quantity} × {money(i.price)}
                </span>
              </article>
            ))}
            <h3>
              {money(o.total)} · {o.payments.method} · {o.payments.status}
            </h3>
            <p>{o.tracking}</p>
          </div>
          <button className="btn secondary" onClick={() => window.print()}>
            Print summary
          </button>
          {(orderSteps[o.status] ?? []).map((status) => (
            <Confirm
              key={status}
              label={'Mark ' + status}
              method="PATCH"
              path={'/admin/orders/' + o.id}
              body={{ status }}
            >
              {status === 'shipped' && (
                <label>
                  Carrier and tracking number
                  <input name="tracking" required />
                </label>
              )}
            </Confirm>
          ))}
          {o.payments.status === 'pending' &&
            (o.payments.method !== 'cod' || o.status === 'delivered') && (
              <Confirm
                label="Verify receipt of payment"
                method="POST"
                path={'/admin/payments/' + o.id}
              >
                <label>
                  Verified transaction or receipt number
                  <input name="reference" required />
                </label>
              </Confirm>
            )}
          <Upload path={file} />
          <Download path={file} />
        </section>
      </Modal>
    </article>
  )
}
