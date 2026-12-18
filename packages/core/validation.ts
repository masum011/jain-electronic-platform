import { z } from 'zod'
export const id = z.uuid()
export const name = z.string().trim().min(1).max(120)
const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9]{10,13}$/)
export const email = z.email().max(254)
export const password = z.string().min(10).max(128)
export const login = z.strictObject({ email, password: z.string().min(1).max(128) })
export const applicant = z.strictObject({
  name,
  email,
  account: z.literal('retailer'),
  business: name,
  phone,
})
export const customer = z.strictObject({ name, email, account: z.literal('customer') })
export const signup = z.discriminatedUnion('account', [
  customer.extend({ password }),
  applicant.extend({ password }),
])
export const address = z.strictObject({
  recipient: name,
  phone,
  street: z.string().trim().min(4).max(300),
  city: name,
  state: name,
  pin: z.string().regex(/^[1-9]\d{5}$/),
})
export const product = z.strictObject({
  name,
  brand_id: id,
  category_id: id,
  model: name,
  description: z.string().trim().min(1).max(5000),
  warranty: name,
  specs: z.record(name, z.string().max(400)),
  visible: z.boolean(),
  featured: z.boolean(),
  active: z.boolean().default(true),
})
const paise = z.int().min(1).max(100000000)
export const variant = z
  .strictObject({
    name,
    sku: name,
    active: z.boolean().default(true),
    cost: paise.or(z.literal(0)),
    mrp: paise,
    retail: paise,
    wholesale: paise,
  })
  .refine((v) => v.wholesale <= v.retail && v.retail <= v.mrp, 'Check retail, wholesale and MRP')
export const page = z.object({
  q: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.enum(['newest', 'oldest', 'name']).default('newest'),
  filter: z.string().max(120).optional(),
})
export const checkout = z.strictObject({
  address: id,
  key: id,
  method: z.enum(['cod', 'upi', 'bank']),
  items: z
    .array(z.strictObject({ id, quantity: z.int().min(1).max(999), price: paise }))
    .min(1)
    .max(50),
})
