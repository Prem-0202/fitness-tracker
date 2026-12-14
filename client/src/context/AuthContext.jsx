import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('authToken')
    const storedUser = localStorage.getItem('userData')
    if (storedToken) {
      setToken(storedToken)
      if (storedUser) {
        try { setUser(JSON.parse(storedUser)) } catch {}
      }
      // Refresh user data from API
      fetchUserProfile(storedToken)
    }
    setLoading(false)
  }, [])

  async function fetchUserProfile(tok) {
    try {
      const res = await fetch('/api/users/profile', {
        headers: { Authorization: `Bearer ${tok}` }
      })
      if (res.ok) {
        const data = await res.json()
        setUser(data.user)
        localStorage.setItem('userData', JSON.stringify(data.user))
        localStorage.setItem('userName', data.user.name)
        localStorage.setItem('userEmail', data.user.email)
      }
    } catch {}
  }

  function login(tok, userData) {
    setToken(tok)
    setUser(userData)
    localStorage.setItem('authToken', tok)
    localStorage.setItem('isLoggedIn', 'true')
    localStorage.setItem('userData', JSON.stringify(userData))
    localStorage.setItem('userName', userData.name)
    localStorage.setItem('userEmail', userData.email)
  }

  function logout() {
    setToken(null)
    setUser(null)
    localStorage.clear()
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
