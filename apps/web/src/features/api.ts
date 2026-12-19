'use client'
import { client } from '@jain/api'
import { useQuery } from '@tanstack/react-query'
import type { Profile } from '@jain/core'
export const api = client(
  process.env.NODE_ENV === 'production'
    ? ''
    : process.env.NEXT_PUBLIC_API_ORIGIN || 'http://localhost:4000',
)
export const useData = <T>(path: string, enabled = true) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled })
export const useMe = () => useData<Profile | null>('/me')
