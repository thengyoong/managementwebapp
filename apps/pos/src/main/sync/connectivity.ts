import { BrowserWindow } from 'electron'

const OPS_URL = process.env.OPS_URL ?? 'http://localhost:3003'
let _online = true
let _heartbeatTimer: NodeJS.Timeout | null = null

export function isOnline(): boolean {
  return _online
}

async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${OPS_URL}/api/v1/health`, { signal: AbortSignal.timeout(5000) })
    return res.ok
  } catch {
    return false
  }
}

function broadcast(online: boolean) {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send('sync:status-changed', { online })
    }
  }
}

export function startHeartbeat() {
  if (_heartbeatTimer) return

  _heartbeatTimer = setInterval(async () => {
    const nowOnline = await checkHealth()
    if (nowOnline !== _online) {
      _online = nowOnline
      broadcast(_online)
    }
  }, 30_000)

  checkHealth().then((ok) => {
    _online = ok
    broadcast(_online)
  })
}

export function stopHeartbeat() {
  if (_heartbeatTimer) {
    clearInterval(_heartbeatTimer)
    _heartbeatTimer = null
  }
}
