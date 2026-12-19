export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}
export function client(origin: string) {
  let refreshing: Promise<unknown> | undefined
  async function request<T>(
    path: string,
    method = 'GET',
    body?: unknown,
    retry = true,
  ): Promise<T> {
    const file = body instanceof File
    const response = await fetch(origin + '/api/v1' + path, {
      credentials: 'include',
      method,
      cache: 'no-store',
      headers: body ? { 'Content-Type': file ? body.type : 'application/json' } : undefined,
      body: file ? body : JSON.stringify(body),
    })
    if (response.status === 401 && retry && !path.startsWith('/auth/')) {
      refreshing ??= request('/auth/refresh', 'POST', undefined, false).finally(() => {
        refreshing = undefined
      })
      await refreshing
      return request<T>(path, method, body, false)
    }
    if (response.status === 413)
      throw new ApiError(413, 'Upload too large. Try a file of 4 MiB or less.')
    const result = await response.json().catch(() => null)
    if (!response.ok || !result?.success)
      throw new ApiError(
        response.status,
        result?.message || 'Service unavailable. Please try again.',
      )
    return result.data as T
  }
  return request
}
