import { Router, raw } from 'express'
import sharp from 'sharp'
import { z } from 'zod'
import { id } from '@jain/core/validation'
import { db } from '../../config/supabase.js'
import { current, Problem, route, unwrap } from '../../utils/http.js'
import { admin } from '../../middlewares/auth.js'
export const files = Router()
const upload = raw({ type: () => true, limit: process.env.VERCEL === '1' ? '4mb' : '5mb' })
files.post(
  '/images/:bucket/:id',
  admin,
  upload,
  route(async (req) => {
    const target = id.parse(req.params.id)
    const bucket = z.enum(['product-images', 'brand-assets']).parse(req.params.bucket)
    if (!Buffer.isBuffer(req.body)) throw new Problem(400, 'Select an image.')
    const image = sharp(req.body, { limitInputPixels: 20000000, failOn: 'warning' })
    const meta = await image.metadata().catch(() => null)
    if (
      !meta ||
      !['jpeg', 'png', 'webp', 'avif', 'heif'].includes(meta.format) ||
      !req.is('image/' + (meta.format === 'heif' ? 'avif' : meta.format)) ||
      Number(meta.pages) > 1
    )
      throw new Problem(400, 'Use a JPEG, PNG, WebP or AVIF image.')
    const buffer = await image
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()
      .catch(() => null)
    if (!buffer) throw new Problem(400, 'Invalid image.')
    if (bucket === 'product-images')
      unwrap(await db.from('products').select('id').eq('id', target).single())
    const path = target + '/' + crypto.randomUUID() + '.webp'
    const store = db.storage.from(bucket)
    unwrap(await store.upload(path, buffer, { contentType: 'image/webp' }))
    const url = store.getPublicUrl(path).data.publicUrl
    if (bucket === 'product-images')
      unwrap(await db.from('product_images').insert({ product_id: target, url }))
    return url
  }),
)
files.use('/:bucket/:id', async (req, res, next) => {
  const bucket = z.enum(['retailer-documents', 'invoices']).parse(req.params.bucket)
  const target = id.parse(req.params.id)
  const user = current(res)
  if (bucket === 'retailer-documents') {
    if (user.role !== 'admin' && (user.role !== 'retailer' || user.id !== target))
      throw new Problem(403, 'Access denied.')
    unwrap(await db.from('retailers').select('id').eq('id', target).single())
  } else {
    let query = db.from('orders').select('id').eq('id', target)
    if (user.role !== 'admin') {
      if (req.method !== 'GET') throw new Problem(403, 'Access denied.')
      query = query.eq('user_id', user.id)
    }
    unwrap(await query.single())
  }
  res.locals.store = db.storage.from(bucket)
  res.locals.path = target + '/document.pdf'
  next()
})
files.post(
  '/:bucket/:id',
  upload,
  route(async (req, res) => {
    if (
      !req.is('application/pdf') ||
      !Buffer.isBuffer(req.body) ||
      req.body.subarray(0, 5).toString() !== '%PDF-' ||
      !req.body.subarray(-1024).includes('%%EOF')
    )
      throw new Problem(400, 'A valid PDF is required.')
    unwrap(
      await res.locals.store.upload(res.locals.path, req.body, {
        contentType: 'application/pdf',
        upsert: true,
      }),
    )
  }),
)
files.get(
  '/:bucket/:id',
  route(async (_, res) => {
    const { error, data } = await res.locals.store.createSignedUrl(res.locals.path, 60, {
      download: true,
    })
    if (error) throw new Problem(404, 'Document unavailable.')
    return data.signedUrl
  }),
)
