import { create } from 'zustand'
import Cookies from 'js-cookie'
import { User } from '@/lib/types'

interface AuthStore {
  user: User | null
  access: string | null
  refresh: string | null
  isAuthenticated: boolean
  setAuth: (user: User, access: string, refresh: string) => void
  clearAuth: () => void
  loadFromCookies: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  access: null,
  refresh: null,
  isAuthenticated: false,

  setAuth: (user, access, refresh) => {
    Cookies.set('access', access, { expires: 1 })
    Cookies.set('refresh', refresh, { expires: 7 })
    Cookies.set('user', JSON.stringify(user), { expires: 7 })
    set({ user, access, refresh, isAuthenticated: true })
  },

  clearAuth: () => {
    Cookies.remove('access')
    Cookies.remove('refresh')
    Cookies.remove('user')
    set({ user: null, access: null, refresh: null, isAuthenticated: false })
  },

  loadFromCookies: () => {
    const access = Cookies.get('access')
    const refresh = Cookies.get('refresh')
    const userStr = Cookies.get('user')
    if (access && refresh && userStr) {
      try {
        const user = JSON.parse(userStr)
        set({ user, access, refresh, isAuthenticated: true })
      } catch {
        Cookies.remove('access')
        Cookies.remove('refresh')
        Cookies.remove('user')
      }
    }
  },
}))
