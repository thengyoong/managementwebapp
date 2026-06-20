const IAM_URL = process.env.NEXT_PUBLIC_IAM_URL ?? 'http://localhost:3001'

export interface LoginResponse {
  access_token: string
  refresh_token: string
  expires_in: number
  user: {
    id: string
    email: string
    displayName: string
    nationId: string | null
    roles: string[]
    permissions: string[]
  }
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const res = await fetch(`${IAM_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Login failed' }))
    throw new Error(err.message ?? 'Login failed')
  }

  return res.json()
}

export async function getMe(token: string) {
  const res = await fetch(`${IAM_URL}/api/v1/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error('Unauthorized')
  return res.json()
}
