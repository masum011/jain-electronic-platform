import { db } from '../../config/supabase.js'
import { priceColumn } from '../pricing/service.js'
import type { Profile } from '@jain/core'
export const productFields = 'id,name,description,model,warranty,specs,featured'
export const adminFields =
  productFields +
  ',visible,active,category_id,brand_id,product_images(id,url),product_variants(id,name,sku,active,product_prices(cost,retail,wholesale,mrp),inventory(stock,reserved,available))'
export function publicQuery(profile?: Profile) {
  const projection =
    productFields +
    ',brands!inner(name),categories!inner(name),product_images(url),product_variants!inner(id,name,sku,product_prices!inner(mrp,price:' +
    priceColumn(profile) +
    '),inventory!inner(available))'
  return db
    .from('products')
    .select(projection, { count: 'exact' })
    .eq('active', true)
    .eq('visible', true)
    .eq('categories.active', true)
    .eq('brands.active', true)
    .eq('product_variants.active', true)
    .order('position', { referencedTable: 'product_images' })
    .order('created_at', { referencedTable: 'product_variants' })
}
