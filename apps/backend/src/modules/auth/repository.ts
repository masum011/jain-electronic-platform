import { db } from '../../config/supabase.js'
import { Problem, unwrap } from '../../utils/http.js'
import type { Profile } from '@jain/core'
export const fields = 'id,name,email,role,active,retailers(business,phone,status)'
export async function profile(id: string) {
  const user = unwrap(
    await db.from('profiles').select(fields).eq('id', id).maybeSingle(),
  ) as Profile | null
  if (!user?.active) throw new Problem(403, 'Account inactive or not provisioned.')
  return user
}
