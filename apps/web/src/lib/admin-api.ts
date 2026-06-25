import { refreshAccessToken } from './auth'

const ADMIN_URL = process.env.NEXT_PUBLIC_ADMIN_URL ?? 'http://localhost:3002'

async function request<T>(path: string, token: string, opts?: RequestInit): Promise<T> {
  const doFetch = (t: string) =>
    fetch(`${ADMIN_URL}/api/v1${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${t}`,
        ...opts?.headers,
      },
    })

  let res = await doFetch(token)

  if (res.status === 401) {
    const newToken = await refreshAccessToken()
    if (newToken) res = await doFetch(newToken)
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }))
    throw new Error((err as any).message ?? res.statusText)
  }
  return res.json()
}

export const listOutlets = (token: string, brandId?: string) =>
  request<any[]>(`/outlets${brandId ? `?brandId=${brandId}` : ''}`, token)
