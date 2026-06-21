import { createConnection } from 'net'

export interface KitchenChitItem {
  name: string
  quantity: number
  notes?: string
  modifiers: { name: string }[]
}

export function buildKitchenChitText(orderNumber: string, tableNumber: string | undefined, printerName: string, items: KitchenChitItem[]): string {
  const W = 42
  const lines: string[] = []
  const now = new Date().toLocaleTimeString('en-MY', { hour: '2-digit', minute: '2-digit' })

  lines.push('*** KITCHEN ORDER ***')
  lines.push(`${printerName.toUpperCase()}`)
  lines.push('-'.repeat(W))
  lines.push(`Order : ${orderNumber}`)
  if (tableNumber) lines.push(`Table : ${tableNumber}`)
  lines.push(`Time  : ${now}`)
  lines.push('='.repeat(W))

  for (const item of items) {
    lines.push(`${item.quantity}x  ${item.name}`)
    for (const m of item.modifiers) lines.push(`      + ${m.name}`)
    if (item.notes) lines.push(`      * ${item.notes}`)
  }

  lines.push('-'.repeat(W))
  lines.push('')
  return lines.join('\n')
}

export async function printKitchenChit(
  ipAddress: string,
  port: number,
  orderNumber: string,
  tableNumber: string | undefined,
  printerName: string,
  items: KitchenChitItem[],
): Promise<void> {
  const text = buildKitchenChitText(orderNumber, tableNumber, printerName, items)
  const ESC = Buffer.from([0x1b])
  const INIT = Buffer.concat([ESC, Buffer.from('@')])
  const BOLD_ON = Buffer.concat([ESC, Buffer.from('E\x01')])
  const BOLD_OFF = Buffer.concat([ESC, Buffer.from('E\x00')])
  const CUT = Buffer.concat([ESC, Buffer.from('d\x04')])

  await new Promise<void>((resolve, reject) => {
    const socket = createConnection({ host: ipAddress, port }, () => {
      socket.write(INIT)
      socket.write(BOLD_ON)
      socket.write(Buffer.from(text, 'ascii'))
      socket.write(BOLD_OFF)
      socket.write(CUT)
      socket.end()
      resolve()
    })
    socket.on('error', reject)
    setTimeout(() => reject(new Error(`Kitchen printer timeout: ${ipAddress}`)), 5000)
  })
}
