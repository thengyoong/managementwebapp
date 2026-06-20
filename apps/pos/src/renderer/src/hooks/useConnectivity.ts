import { useState, useEffect } from 'react'

export function useConnectivity() {
  const [online, setOnline] = useState(true)

  useEffect(() => {
    window.pos.sync.getStatus().then((s) => setOnline(s.online))

    window.pos.on('sync:status-changed', ({ online: o }: { online: boolean }) => {
      setOnline(o)
    })
  }, [])

  return online
}
