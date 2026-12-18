import type { Listing } from '@jain/core'
type Row = Omit<Listing, 'brand' | 'category' | 'variants' | 'images'> & {
  brands: { name: string }
  categories: { name: string }
  product_images: { url: string }[]
  product_variants: {
    id: string
    sku: string
    name: string
    product_prices: { price: number; mrp: number }
    inventory: { available: number }
  }[]
}
export function present({
  brands,
  categories,
  product_images,
  product_variants,
  ...product
}: Row): Listing {
  return {
    ...product,
    brand: brands.name,
    category: categories.name,
    images: product_images.map((i) => i.url),
    variants: product_variants.map(({ inventory, product_prices, ...v }) => ({
      ...v,
      ...inventory,
      ...product_prices,
    })),
  }
}
