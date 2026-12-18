'use client'
import { useState } from 'react'
import { money, methods, type Method, type Page, type Order } from '@jain/core'
import { Button } from '@jain/ui/button'
import { api, useData } from './api'
import { addressText } from './Addresses'
export function Orders() {
  const [page, set] = useState(1)
  const [missing, mark] = useState('')
  const { data, error } = useData<Page<Order>>('/orders?size=10&page=' + page)
  const options = useData<Record<Method, string>>('/orders/methods')
  if (error) return <p role="alert">{error.message}</p>
  if (!data) return <p>Loading orders…</p>
  return (
    <>
      {!data.total && <p>No orders yet.</p>}
      {data.items.map((o) => (
        <article className="panel stack" key={o.id}>
          <small>
            {new Date(o.created_at).toLocaleString()} · {o.id}
          </small>
          <h2 className="capitalize">
            {o.status} · {money(o.total)}
          </h2>
          {o.tracking && <p>Tracking · {o.tracking}</p>}
          {o.order_items.map((i) => (
            <div className="row justify-between" key={i.sku}>
              <span>
                {i.name} × {i.quantity}
              </span>
              {money(i.quantity * i.price)}
            </div>
          ))}
          <p>{addressText(o.delivery)}</p>
          <strong>
            {methods[o.payments.method as Method]} · {o.payments.status}
          </strong>
          {o.payments.status === 'pending' && <p>{options.data?.[o.payments.method as Method]}</p>}
          <Button
            variant="secondary"
            onClick={async () => {
              try {
                location.assign(await api<string>('/files/invoices/' + o.id))
              } catch {
                mark(o.id)
              }
            }}
          >
            Download invoice
          </Button>
          {missing === o.id && 'Invoice unavailable.'}
        </article>
      ))}
      <div className="row">
        {page > 1 && <Button onClick={() => set(page - 1)}>Previous</Button>}
        {data.total > page * 10 && <Button onClick={() => set(page + 1)}>Next</Button>}
      </div>
    </>
  )
}
