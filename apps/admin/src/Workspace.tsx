import { useState } from 'react'
import {
  money,
  type Product,
  type Page,
  type Profile,
  type Order,
  type Named,
  type Stock,
} from '@jain/core'
import { listPath, useData, type Filters } from './api'
import { Confirm, Download, Modal, Pages, Save } from './controls'
import { Editor, ProductRow } from './Products'
import { Orders, OrderRow } from './Orders'
type Level = Stock & {
  variant_id: string
  product_variants: { sku: string; name: string; products: { name: string } }
}
type Movement = {
  id: string
  created_at: string
  reason: string
  delta: number
  reserved_delta: number
}
function History({ id }: { id: string }) {
  const [page, set] = useState(1)
  const { data, error } = useData<Page<Movement>>(
    '/admin/inventory/' + id + '?size=12&page=' + page,
  )
  if (!data) return <p>{error?.message ?? 'Loading…'}</p>
  return (
    <>
      {data.items.map((m) => (
        <article key={m.id}>
          <div>
            <h3>{m.reason}</h3>
            <small>{new Date(m.created_at).toLocaleString()}</small>
          </div>
          Stock {m.delta} · Reserved {m.reserved_delta}
        </article>
      ))}
      <Pages page={page} set={set} total={data.total} />
    </>
  )
}
function InventoryRow({ item: i }: { item: Level }) {
  return (
    <article>
      <div>
        <h3>
          {i.product_variants.products.name} · {i.product_variants.sku}
        </h3>
        <small>
          {i.stock} on hand · {i.reserved} reserved · {i.available} available{' '}
          {i.available <= 5 && '· Low stock'}
        </small>
      </div>
      <div className="row">
        <Modal label="Adjust">
          <Save
            path={'/admin/inventory/' + i.variant_id}
            transform={(v) => ({ ...v, amount: Number(v.amount) })}
          >
            <label>
              Quantity change (negative for stock out)
              <input required name="amount" type="number" />
            </label>
            <label>
              Reason
              <input required name="note" />
            </label>
          </Save>
        </Modal>
        <Modal label="History">
          <History id={i.variant_id} />
        </Modal>
      </div>
    </article>
  )
}
function Overview() {
  const { data, error } = useData<Record<string, number>>('/admin/metrics')
  const recent = useData<Page<Order>>('/admin/orders?size=5')
  const low = useData<Page<Level>>('/admin/inventory?size=5&filter=low')
  if (!data) return <p>{error?.message ?? 'Loading…'}</p>
  return (
    <div className="stack">
      <div className="metrics">
        {Object.entries(data).map(([k, v]) => (
          <div className="panel" key={k}>
            {k}
            <h2>{k === 'Sales' ? money(v) : v}</h2>
          </div>
        ))}
      </div>
      <section className="panel">
        <h2>Recent orders</h2>
        {recent.data?.items.map((o) => (
          <OrderRow key={o.id} order={o} />
        ))}
        {recent.error?.message}
        {recent.data?.total === 0 && 'No orders yet.'}
      </section>
      <section className="panel">
        <h2>Low stock</h2>
        {low.data?.items.map((i) => (
          <InventoryRow key={i.variant_id} item={i} />
        ))}
        {low.error?.message}
        {low.data?.total === 0 && 'No low-stock variants.'}
      </section>
    </div>
  )
}
function UserRow({ user: u }: { user: Profile }) {
  const r = u.retailers
  const base = '/admin/users/' + u.id
  const shop = '/admin/retailers/' + u.id
  return (
    <article>
      <div>
        <h3>
          {u.name} {r && '· ' + r.business}
        </h3>
        <small>
          {u.email} · {u.active ? (r?.status ?? 'Active') : 'Suspended'}
        </small>
      </div>
      <div className="row">
        <Modal label="Manage" title={u.name}>
          <div className="stack">
            <p>{u.email}</p>
            <Save path={base} method="PATCH">
              <label>
                Name
                <input name="name" required defaultValue={u.name} />
              </label>
            </Save>
            {r && (
              <>
                <Save path={shop} method="PATCH">
                  <label>
                    Business
                    <input name="business" required defaultValue={r.business} />
                  </label>
                  <label>
                    Phone
                    <input name="phone" required defaultValue={r.phone} />
                  </label>
                </Save>
                <Download path={'/files/retailer-documents/' + u.id} />
                <div className="row">
                  {['approved', 'rejected']
                    .filter((s) => s !== r.status)
                    .map((s) => (
                      <Confirm
                        key={s}
                        label={s === 'approved' ? 'Approve' : 'Reject'}
                        path={shop}
                        body={{ status: s }}
                      />
                    ))}
                </div>
              </>
            )}
            <Confirm
              label={u.active ? 'Suspend account' : 'Activate account'}
              path={base}
              body={{ active: !u.active }}
            />
          </div>
        </Modal>
        <Modal label="Purchases">
          <Orders path={'/admin/orders?user=' + u.id} />
        </Modal>
      </div>
    </article>
  )
}
function NamedEditor({ path, item }: { path: string; item?: Named }) {
  return (
    <Modal label={item ? 'Edit' : 'Create'}>
      <Save
        path={path + (item ? '/' + item.id : '')}
        method={item ? 'PUT' : 'POST'}
        transform={(v) => ({ ...v, active: !!v.active })}
      >
        <label>
          Name
          <input required name="name" defaultValue={item?.name} />
        </label>
        <label className="row">
          <input name="active" type="checkbox" defaultChecked={item?.active ?? true} />
          Active
        </label>
      </Save>
    </Modal>
  )
}
const options: Record<string, string[]> = {
  Orders: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'B2B', 'B2C'],
  Products: ['featured', 'hidden', 'inactive'],
  Retailers: ['pending', 'approved', 'rejected', 'inactive'],
  Customers: ['inactive'],
  Inventory: ['low'],
}
type RecordItem = Order | Product | Named | Level | Profile
export default function Workspace({ section }: { section: string }) {
  if (section === 'Overview') return <Overview />
  return <List section={section} />
}
function List({ section: s }: { section: string }) {
  const [f, set] = useState<Filters>({ page: 1, q: '', sort: 'newest', filter: '' })
  const role = s === 'Retailers' ? 'retailer' : s === 'Customers' ? 'customer' : null
  const named = s === 'Brands' || s === 'Categories'
  const path = '/admin/' + (role ? 'users?role=' + role : s.toLowerCase())
  const { data, error, isFetching } = useData<Page<RecordItem>>(listPath(path, f))
  return (
    <div className="stack">
      <div className="row">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            set({ ...f, q: String(new FormData(e.currentTarget).get('q')), page: 1 })
          }}
        >
          <input
            placeholder={
              s === 'Inventory'
                ? 'Search SKU'
                : s === 'Orders'
                  ? 'Recipient or order ID'
                  : 'Search ' + s.toLowerCase()
            }
            aria-label="Search"
            name="q"
          />
          <button className="btn secondary">Search</button>
        </form>
        <select
          aria-label="Filter"
          value={f.filter}
          onChange={(e) => set({ ...f, filter: e.target.value, page: 1 })}
        >
          <option value="">All</option>
          {(options[s] ?? ['active', 'inactive']).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Sort"
          value={f.sort}
          onChange={(e) => set({ ...f, sort: e.target.value, page: 1 })}
        >
          <option value="newest">{s === 'Inventory' ? 'Most available' : 'Newest'}</option>
          <option value="oldest">{s === 'Inventory' ? 'Least available' : 'Oldest'}</option>
          {!['Inventory', 'Orders'].includes(s) && <option value="name">Name</option>}
        </select>
        {named && <NamedEditor path={path} />}
        {s === 'Products' && <Editor />}
        {role && (
          <Modal label={'Invite ' + role}>
            <Save
              path="/admin/users"
              transform={(v) => ({ ...v, account: role })}
              label="Send invitation"
            >
              <label>
                Name
                <input name="name" required />
              </label>
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              {role === 'retailer' && (
                <>
                  <label>
                    Business
                    <input name="business" required />
                  </label>
                  <label>
                    Phone
                    <input name="phone" required />
                  </label>
                </>
              )}
            </Save>
          </Modal>
        )}
      </div>
      {error && <p role="alert">{error.message}</p>}
      {isFetching && 'Loading…'}
      {data && (
        <>
          <section className="panel">
            {data.items.length === 0 && 'No matching records.'}
            {data.items.map((item) => {
              if ('order_items' in item) return <OrderRow order={item} key={item.id} />
              if ('email' in item) return <UserRow user={item} key={item.id} />
              if ('variant_id' in item) return <InventoryRow item={item} key={item.variant_id} />
              if ('product_variants' in item) return <ProductRow item={item} key={item.id} />
              return (
                <article key={item.id}>
                  <h3>
                    {item.name} {!item.active && '· Inactive'}
                  </h3>
                  <div className="row">
                    <NamedEditor path={path} item={item} />
                    {item.active && (
                      <Confirm label="Deactivate" method="DELETE" path={path + '/' + item.id} />
                    )}
                  </div>
                </article>
              )
            })}
          </section>
          <Pages page={f.page} total={data.total} set={(page) => set({ ...f, page })} />
        </>
      )}
    </div>
  )
}
