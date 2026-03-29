'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

export default function Home() {
  const router = useRouter()
  const { isAuthenticated, user, loadFromCookies } = useAuthStore()

  useEffect(() => {
    loadFromCookies()
  }, [])

  useEffect(() => {
    if (isAuthenticated && user) {
      if (user.role === 'admin') router.replace('/admin')
      else if (user.role === 'service_professional') router.replace('/professional')
      else router.replace('/customer')
    } else {
      router.replace('/auth/login')
    }
  }, [isAuthenticated, user])

  return null
}
