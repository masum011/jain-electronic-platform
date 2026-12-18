import type { Named, Page, Product, Variant } from '@jain/core'
import { money } from '@jain/core'
import { useData } from './api'
import { Confirm, Modal, Save, Upload } from './controls'
function Choice({ field, value }: { field: string; value?: string }) {
  const { data, error } = useData<Page<Named>>(
    '/admin/' + (field === 'brand' ? 'brands' : 'categories') + '?size=100&sort=name',
  )
  return (
    <label>
      {field}
      {error?.message}
      {data && (
        <select name={field + '_id'} required defaultValue={value ?? ''}>
          <option value="">Select {field}</option>
          {data.items.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      )}
    </label>
  )
}
export function Editor({ item }: { item?: Product }) {
  return (
    <Modal label={item ? 'Edit' : 'New product'} title="Product details">
      <Save
        path={'/admin/products' + (item ? '/' + item.id : '')}
        method={item ? 'PUT' : 'POST'}
        transform={(v) => ({
          ...v,
          specs: JSON.parse(v.specs),
          visible: !!v.visible,
          featured: !!v.featured,
          active: !!v.active,
        })}
      >
        <label>
          Product name
          <input name="name" required defaultValue={item?.name} />
        </label>
        <div className="pair">
          <Choice field="brand" value={item?.brand_id} />
          <Choice field="category" value={item?.category_id} />
        </div>
        <label>
          Model number
          <input name="model" required defaultValue={item?.model} />
        </label>
        <label>
          Description
          <textarea name="description" required defaultValue={item?.description} />
        </label>
        <label>
          Specifications (JSON)
          <textarea
            name="specs"
            required
            defaultValue={JSON.stringify(item?.specs ?? {}, null, 2)}
          />
        </label>
        <label>
          Warranty
          <input name="warranty" required defaultValue={item?.warranty} />
        </label>
        <div className="row">
          {(['visible', 'featured', 'active'] as const).map((key) => (
            <label className="row" key={key}>
              <input type="checkbox" name={key} defaultChecked={item?.[key] ?? key === 'active'} />
              {key}
            </label>
          ))}
        </div>
        <p className="muted">Add an active variant to publish a visible product.</p>
      </Save>
    </Modal>
  )
}
function VariantForm({ base, item }: { base: string; item?: Variant }) {
  const keys = ['cost', 'mrp', 'retail', 'wholesale'] as const
  return (
    <Modal label={item ? 'Edit variant' : 'New variant'}>
      <Save
        path={base + '/variants' + (item ? '/' + item.id : '')}
        method={item ? 'PUT' : 'POST'}
        transform={(v) => ({
          ...v,
          active: !!v.active,
          ...Object.fromEntries(keys.map((k) => [k, Math.round(Number(v[k]) * 100)])),
        })}
      >
        <label>
          Variant
          <input name="name" required defaultValue={item?.name} />
        </label>
        <label>
          SKU
          <input name="sku" required defaultValue={item?.sku} />
        </label>
        <div className="pair">
          {keys.map((k) => (
            <label key={k}>
              {k} (₹)
              <input
                type="number"
                min={k === 'cost' ? 0 : 0.01}
                required
                step=".01"
                name={k}
                defaultValue={item ? item.product_prices[k] / 100 : ''}
              />
            </label>
          ))}
        </div>
        <label className="row">
          <input type="checkbox" name="active" defaultChecked={item?.active ?? true} />
          Active
        </label>
      </Save>
    </Modal>
  )
}
export function ProductRow({ item: p }: { item: Product }) {
  const base = '/admin/products/' + p.id
  return (
    <article>
      <div>
        <h3>{p.name}</h3>
        <small>
          {p.model} · {!p.active ? 'Inactive' : p.visible ? 'Visible' : 'Hidden'} ·{' '}
          {p.product_variants.reduce((n, v) => n + v.inventory.available, 0)} available
        </small>
      </div>
      <div className="row">
        <Editor item={p} />
        <Modal label="Variants & images" title={p.name}>
          <div className="stack">
            {p.product_variants.map((v) => (
              <section key={v.id} className="panel stack">
                <h3>
                  {v.name} · {v.sku} {!v.active && '· Inactive'}
                </h3>
                <p>
                  {v.inventory.available} available · {v.inventory.reserved} reserved
                </p>
                <p>
                  Retail {money(v.product_prices.retail)} · Wholesale{' '}
                  {money(v.product_prices.wholesale)}
                </p>
                <VariantForm base={base} item={v} />
              </section>
            ))}
            <VariantForm base={base} />
            <Upload path={'/files/images/product-images/' + p.id} image />
            {p.product_images.map((i) => (
              <div key={i.id} className="row">
                <img width="80" src={i.url} alt={p.name} />
                <Confirm label="Remove image" path={base + '/images/' + i.id} method="DELETE" />
              </div>
            ))}
          </div>
        </Modal>
        {p.active && <Confirm label="Deactivate" path={base} method="DELETE" />}
      </div>
    </article>
  )
}
