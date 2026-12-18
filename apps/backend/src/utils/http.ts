import type { Request, Response, RequestHandler } from 'express'
import { z } from 'zod'
import type { Profile } from '@jain/core'
import { page } from '@jain/core/validation'
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}
export function unwrap<T>(result: {
  error: { code?: string; message: string } | null
  data: T
}): NonNullable<T> {
  const { data, error } = result
  if (error) {
    if (error.code === 'P0001') throw new Problem(409, error.message)
    if (error.code === '23505')
      throw new Problem(409, 'A record with these details already exists.')
    if (error.code === 'PGRST116') throw new Problem(404, 'Record not found.')
    if (error.code?.startsWith('23'))
      throw new Problem(409, 'Check the values and related records.')
    console.error(JSON.stringify({ event: 'database_error', code: error.code }))
    throw new Problem(503, 'Store service unavailable. Please try again later.')
  }
  return data as NonNullable<T>
}
export const current = (res: Response) => res.locals.profile as Profile
export const route =
  (fn: (req: Request, res: Response) => unknown): RequestHandler =>
  async (req, res) => {
    const data = await fn(req, res)
    res.json({ success: true, data: data ?? null })
  }
export const pagination = (input: unknown) => {
  const args = page.parse(input)
  return {
    ...args,
    from: (args.page - 1) * args.size,
    to: args.page * args.size - 1,
    ascending: args.sort !== 'newest',
    column: args.sort === 'name' ? 'name' : 'created_at',
    pattern: '%' + args.q.replace(/[,%_()*\\]/g, ' ') + '%',
  }
}
export const named = z.strictObject({
  name: z.string().trim().min(1).max(100),
  active: z.boolean().default(true),
})
