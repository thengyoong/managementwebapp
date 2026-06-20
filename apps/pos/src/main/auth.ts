import { safeStorage, app } from 'electron'
import path from 'path'
import fs from 'fs'
import type { AuthSession, PosUser } from '../shared/types'

const IAM_URL = process.env.IAM_URL ?? 'http://localhost:3001'

function sessionPath(): string {
  return path.join(app.getPath('userData'), 'fnb-pos', 'session.enc')
}

function saveSession(session: AuthSession) {
  const json = JSON.stringify(session)
  const encrypted = safeStorage.isEncryptionAvailable()
    ? safeStorage.encryptString(json)
    : Buffer.from(json, 'utf8')
  fs.mkdirSync(path.dirname(sessionPath()), { recursive: true })
  fs.writeFileSync(sessionPath(), encrypted)
}

function loadSession(): AuthSession | null {
  try {
    if (!fs.existsSync(sessionPath())) return null
    const data = fs.readFileSync(sessionPath())
    const json = safeStorage.isEncryptionAvailable()
      ? safeStorage.decryptString(data)
      : data.toString('utf8')
    return JSON.parse(json) as AuthSession
  } catch {
    return null
  }
}

function clearSession() {
  try { fs.unlinkSync(sessionPath()) } catch {}
}

let _session: AuthSession | null = null

export async function login(email: string, password: string): Promise<PosUser> {
  const res = await fetch(`${IAM_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Login failed' })) as any
    throw new Error(err.message ?? 'Login failed')
  }

  const data = await res.json() as any
  const session: AuthSession = {
    user: {
      id: data.user.id,
      email: data.user.email,
      displayName: data.user.displayName,
      nationId: data.user.nationId ?? null,
      roles: data.user.roles ?? [],
      permissions: data.user.permissions ?? [],
    },
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: Date.now() + (data.expires_in ?? 900) * 1000,
  }

  _session = session
  saveSession(session)
  return session.user
}

export function logout() {
  _session = null
  clearSession()
}

export function getSession(): AuthSession | null {
  if (_session) return _session
  _session = loadSession()
  return _session
}

export function getUser(): PosUser | null {
  return getSession()?.user ?? null
}

export async function getValidToken(): Promise<string | null> {
  const session = getSession()
  if (!session) return null

  if (Date.now() < session.expiresAt - 60_000) {
    return session.accessToken
  }

  try {
    const res = await fetch(`${IAM_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refreshToken }),
    })

    if (!res.ok) {
      logout()
      return null
    }

    const data = await res.json() as any
    const updated: AuthSession = {
      ...session,
      accessToken: data.access_token,
      expiresAt: Date.now() + (data.expires_in ?? 900) * 1000,
    }
    _session = updated
    saveSession(updated)
    return updated.accessToken
  } catch {
    return session.accessToken
  }
}
