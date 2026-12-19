'use client'
import { client } from '@jain/api'
import { localApiOrigin } from '@jain/core/origins'
import { useQuery } from '@tanstack/react-query'
import type { Profile } from '@jain/core'
export const api = client(
  process.env.NODE_ENV === 'production'
    ? ''
    : localApiOrigin,
  'web',
)
export const useData = <T>(path: string, enabled = true) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled })
export const useMe = () => useData<Profile | null>('/me')
