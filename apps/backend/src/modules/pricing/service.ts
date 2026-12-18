import { isWholesale, type Profile } from '@jain/core'
export const priceColumn = (profile?: Profile) => (isWholesale(profile) ? 'wholesale' : 'retail')
