import { useState, useEffect } from 'react'
import type { PosUser, LocalShift, LocalOrder, ZReport } from '../../shared/types'
import LoginScreen from './screens/LoginScreen'
import ShiftOpenScreen from './screens/ShiftOpenScreen'
import HomeScreen from './screens/HomeScreen'
import OrderScreen from './screens/OrderScreen'
import PaymentScreen from './screens/PaymentScreen'
import ShiftCloseScreen from './screens/ShiftCloseScreen'
import StatusBar from './components/StatusBar'

export type Screen =
  | { name: 'login' }
  | { name: 'shift-open' }
  | { name: 'home' }
  | { name: 'order'; orderId: string; tableId?: string }
  | { name: 'payment'; orderId: string }
  | { name: 'shift-close' }

export interface AppState {
  user: PosUser | null
  outletId: string
  shift: LocalShift | null
}

const OUTLET_ID = import.meta.env.VITE_OUTLET_ID ?? ''

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'login' })
  const [appState, setAppState] = useState<AppState>({ user: null, outletId: OUTLET_ID, shift: null })
  const [zReport, setZReport] = useState<ZReport | null>(null)

  useEffect(() => {
    window.pos.auth.validateSession().then((user) => {
      if (user) {
        setAppState((s) => ({ ...s, user }))
        checkShift(OUTLET_ID)
      }
    })
  }, [])

  async function checkShift(outletId: string) {
    const shift = await window.pos.shifts.getCurrent(outletId)
    if (shift) {
      setAppState((s) => ({ ...s, shift }))
      setScreen({ name: 'home' })
    } else {
      setScreen({ name: 'shift-open' })
    }
  }

  function handleLogin(user: PosUser) {
    setAppState((s) => ({ ...s, user }))
    checkShift(appState.outletId)
  }

  function handleShiftOpen(shift: LocalShift) {
    setAppState((s) => ({ ...s, shift }))
    setScreen({ name: 'home' })
  }

  function handleOpenOrder(orderId: string, tableId?: string) {
    setScreen({ name: 'order', orderId, tableId })
  }

  function handlePay(orderId: string) {
    setScreen({ name: 'payment', orderId })
  }

  function handleOrderClose(order: LocalOrder) {
    setScreen({ name: 'home' })
  }

  function handlePaymentDone(order: LocalOrder) {
    setScreen({ name: 'home' })
  }

  async function handleCloseShift(report: ZReport) {
    setZReport(report)
    setAppState((s) => ({ ...s, shift: null }))
    setScreen({ name: 'login' })
  }

  const commonProps = { appState, setScreen }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {appState.user && screen.name !== 'login' && (
        <StatusBar
          user={appState.user}
          shift={appState.shift}
          onCloseShift={() => setScreen({ name: 'shift-close' })}
        />
      )}

      <div style={{ flex: 1, overflow: 'hidden' }}>
        {screen.name === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
            zReport={zReport}
            onDismissReport={() => setZReport(null)}
          />
        )}
        {screen.name === 'shift-open' && (
          <ShiftOpenScreen
            appState={appState}
            onShiftOpen={handleShiftOpen}
          />
        )}
        {screen.name === 'home' && (
          <HomeScreen
            appState={appState}
            onOpenOrder={handleOpenOrder}
            onSessionExpired={() => {
              setAppState(s => ({ ...s, user: null, shift: null }))
              setScreen({ name: 'login' })
            }}
          />
        )}
        {screen.name === 'order' && (
          <OrderScreen
            appState={appState}
            orderId={screen.orderId}
            tableId={screen.tableId}
            onBack={() => setScreen({ name: 'home' })}
            onPay={handlePay}
            onClose={handleOrderClose}
          />
        )}
        {screen.name === 'payment' && (
          <PaymentScreen
            appState={appState}
            orderId={screen.orderId}
            onBack={() => setScreen({ name: 'order', orderId: screen.orderId })}
            onDone={handlePaymentDone}
          />
        )}
        {screen.name === 'shift-close' && (
          <ShiftCloseScreen
            appState={appState}
            onDone={handleCloseShift}
            onCancel={() => setScreen({ name: 'home' })}
          />
        )}
      </div>
    </div>
  )
}

declare global {
  interface Window {
    pos: import('../../shared/types').PosAPI
  }
}
