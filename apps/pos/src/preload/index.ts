import { contextBridge, ipcRenderer } from 'electron'
import type { PosAPI } from '../shared/types'

const api: PosAPI = {
  auth: {
    login: (email, password) => ipcRenderer.invoke('auth:login', email, password),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getSession: () => ipcRenderer.invoke('auth:getSession'),
  },
  menu: {
    sync: (outletId) => ipcRenderer.invoke('menu:sync', outletId),
    getCategories: () => ipcRenderer.invoke('menu:getCategories'),
    getLastSyncAt: () => ipcRenderer.invoke('menu:getLastSyncAt'),
  },
  tables: {
    getFloor: (outletId) => ipcRenderer.invoke('tables:getFloor', outletId),
    updateStatus: (tableId, status) => ipcRenderer.invoke('tables:updateStatus', tableId, status),
  },
  orders: {
    create: (outletId, tableId, shiftId, guestCount) => ipcRenderer.invoke('orders:create', outletId, tableId, shiftId, guestCount),
    addItem: (orderId, menuItemId, quantity, modifiers, notes) => ipcRenderer.invoke('orders:addItem', orderId, menuItemId, quantity, modifiers, notes),
    voidItem: (orderId, itemId, reason) => ipcRenderer.invoke('orders:voidItem', orderId, itemId, reason),
    cancelEmpty: (orderId) => ipcRenderer.invoke('orders:cancelEmpty', orderId),
    getOrder: (orderId) => ipcRenderer.invoke('orders:getOrder', orderId),
    getLive: (outletId) => ipcRenderer.invoke('orders:getLive', outletId),
    updateStatus: (orderId, status) => ipcRenderer.invoke('orders:updateStatus', orderId, status),
    processPayment: (orderId, method, amount, tenderedAmount) => ipcRenderer.invoke('orders:processPayment', orderId, method, amount, tenderedAmount),
  },
  shifts: {
    open: (outletId, openingFloat) => ipcRenderer.invoke('shifts:open', outletId, openingFloat),
    close: (shiftId, closingCash) => ipcRenderer.invoke('shifts:close', shiftId, closingCash),
    getCurrent: (outletId) => ipcRenderer.invoke('shifts:getCurrent', outletId),
  },
  sync: {
    getStatus: () => ipcRenderer.invoke('sync:getStatus'),
    drain: () => ipcRenderer.invoke('sync:drain'),
  },
  printer: {
    printReceipt: (orderId) => ipcRenderer.invoke('printer:printReceipt', orderId),
    getAll: () => ipcRenderer.invoke('printer:getAll'),
    fireOrder: (orderId) => ipcRenderer.invoke('printer:fireOrder', orderId),
  },
  on: (channel, listener) => {
    ipcRenderer.on(channel, (_event, ...args) => listener(...args))
  },
  off: (channel, listener) => {
    ipcRenderer.off(channel, listener as any)
  },
}

contextBridge.exposeInMainWorld('pos', api)
