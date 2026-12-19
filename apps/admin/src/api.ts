import { client } from '@jain/api'
import { localApiOrigin } from '@jain/core/origins'
import { QueryClient, useQuery, useMutation } from '@tanstack/react-query'
export const api = client(
  import.meta.env.PROD ? '' : localApiOrigin,
  'admin',
)
export const cache = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 20000, refetchOnWindowFocus: false } },
})
export const useData = <T>(path: string) =>
  useQuery({ queryKey: [path], queryFn: () => api<T>(path) })
export function useAction() {
  return useMutation({
    mutationFn: async ({
      path,
      method = 'POST',
      body,
    }: {
      path: string
      method?: string
      body?: unknown
    }) => api(path, method, body),
    onSuccess: () => cache.invalidateQueries(),
  })
}
export const read = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>
export type Filters = { page: number; q: string; filter: string; sort: string }
export const listPath = (path: string, f: Filters) =>
  path +
  (path.includes('?') ? '&' : '?') +
  new URLSearchParams({ ...f, page: String(f.page), size: '12' })
