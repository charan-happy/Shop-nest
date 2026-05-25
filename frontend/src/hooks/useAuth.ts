import { useState, useEffect } from 'react'

export function useAuth() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))

  useEffect(() => {
    const stored = localStorage.getItem('token')
    setToken(stored)
  }, [])

  const logout = () => {
    localStorage.removeItem('token')
    setToken(null)
    window.location.href = '/login'
  }

  return { token, logout }
}