import { create } from 'zustand'

export interface Toast {
  id: string
  message: string
  type?: 'success' | 'error' | 'warning' | 'info'
  duration?: number
}

interface UIState {
  toasts: Toast[]
  addToast: (toast: Omit<Toast, 'id'>) => void
  removeToast: (id: string) => void
  globalLoading: boolean
  setGlobalLoading: (val: boolean) => void
  /** Récord que se está celebrando. */
  record: { id: number; message: string } | null
  celebrateRecord: (message: string) => void
  clearRecord: () => void
}

// Contador y no Date.now(): dos toasts en el mismo milisegundo compartían id y
// al cerrar uno se cerraban ambos.
let nextToastId = 0
let nextRecordId = 0

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  addToast: (toast) =>
    set(state => ({
      toasts: [...state.toasts, { ...toast, id: String(++nextToastId) }],
    })),
  removeToast: (id) =>
    set(state => ({ toasts: state.toasts.filter(t => t.id !== id) })),
  globalLoading: false,
  setGlobalLoading: (val) => set({ globalLoading: val }),
  record: null,
  celebrateRecord: (message) => set({ record: { id: ++nextRecordId, message } }),
  clearRecord: () => set({ record: null }),
}))
