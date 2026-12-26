import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import AsyncStorage from '@react-native-async-storage/async-storage'

export interface User {
  id: string
  email: string
  name: string
  phone?: string | null
  avatarUrl?: string | null
  role: 'USER' | 'SUPER_ADMIN'
  /** @deprecated Se mantiene por compatibilidad con backend/persist. No usar para visibilidad: la tab Rutina es fija. */
  routineEnabled?: boolean
  singleGroupAutoEnter?: boolean
  createdAt?: string
  updatedAt?: string
}

interface AuthState {
  token: string | null
  /** Momento (ms) en que se obtuvo el token. Ausente en sesiones guardadas por versiones anteriores. */
  tokenObtainedAt: number | null
  user: User | null
  isAuthenticated: boolean
  /** User's configured rest day (0 = Monday, 6 = Sunday). Default: 6 (Sunday). Stored locally. */
  restDay: number
  setAuth: (token: string, user: User) => void
  /** Reemplaza el token tras una renovación, sin tocar el usuario. */
  setToken: (token: string) => void
  clearAuth: () => void
  updateUser: (user: Partial<User>) => void
  setRestDay: (day: number) => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      tokenObtainedAt: null,
      user: null,
      isAuthenticated: false,
      restDay: 6, // Default: Sunday (6)
      setAuth: (token, user) => set({ token, tokenObtainedAt: Date.now(), user, isAuthenticated: true }),
      setToken: (token) => set({ token, tokenObtainedAt: Date.now() }),
      clearAuth: () => set({ token: null, tokenObtainedAt: null, user: null, isAuthenticated: false }),
      updateUser: (data) => set(state => ({ user: state.user ? { ...state.user, ...data } : null })),
      setRestDay: (day) => set({ restDay: day }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
)
