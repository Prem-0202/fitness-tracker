import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('userData')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('authToken'))
  const [loading, setLoading] = useState(true)

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('authToken')
    localStorage.removeItem('isLoggedIn')
    localStorage.removeItem('userData')
    localStorage.removeItem('userName')
    localStorage.removeItem('userEmail')
  }, [])

  const fetchUserProfile = useCallback(
    async (tok) => {
      const activeToken = tok || localStorage.getItem('authToken')
      if (!activeToken) return null
      try {
        const res = await fetch('/api/users/profile', {
          headers: { Authorization: `Bearer ${activeToken}` }
        })
        if (res.status === 401) {
          logout()
          return null
        }
        if (res.ok) {
          const data = await res.json()
          if (data.user) {
            setUser(data.user)
            localStorage.setItem('userData', JSON.stringify(data.user))
            localStorage.setItem('userName', data.user.name || '')
            localStorage.setItem('userEmail', data.user.email || '')
            return data.user
          }
        }
      } catch {
        // Keep cached user while offline
      }
      return null
    },
    [logout]
  )

  useEffect(() => {
    let active = true
    async function hydrate() {
      if (token) {
        await fetchUserProfile(token)
      }
      if (active) setLoading(false)
    }
    hydrate()
    return () => {
      active = false
    }
  }, [token, fetchUserProfile])

  function login(tok, userData) {
    setToken(tok)
    setUser(userData)
    localStorage.setItem('authToken', tok)
    localStorage.setItem('isLoggedIn', 'true')
    localStorage.setItem('userData', JSON.stringify(userData))
    localStorage.setItem('userName', userData?.name || '')
    localStorage.setItem('userEmail', userData?.email || '')
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, fetchUserProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
