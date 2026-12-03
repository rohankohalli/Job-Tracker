import { createContext, useContext, useState, useEffect } from 'react'
import { setAccessToken } from '../api/client'
import { login as apiLogin, register as apiRegister, logout as apiLogout, refreshToken } from '../api/auth'
import { useNavigate } from 'react-router-dom'

const AuthContext = createContext()

/* eslint-disable-next-line react-refresh/only-export-components */
export function useAuth() {
  return useContext(AuthContext)
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    // Check if the user is already logged in on mount by attempting a refresh
    const initAuth = async () => {
      try {
        const data = await refreshToken()
        setAccessToken(data.accessToken)
        setUser({ id: data.id, name: data.name, email: data.email })
      } catch {
        // If refresh fails, they are logged out. Do nothing.
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initAuth()
  }, [])

  const login = async (credentials) => {
    const data = await apiLogin(credentials)
    setAccessToken(data.accessToken)
    setUser({ id: data.id, name: data.name, email: data.email })
    navigate('/dashboard')
  }

  const register = async (userData) => {
    const data = await apiRegister(userData)
    setAccessToken(data.accessToken)
    setUser({ id: data.id, name: data.name, email: data.email })
    navigate('/dashboard')
  }

  const logout = async () => {
    try {
      await apiLogout()
    } catch (err) {
      console.error(err)
    } finally {
      setAccessToken(null)
      setUser(null)
      navigate('/login')
    }
  }

  const value = {
    user,
    loading,
    login,
    register,
    logout
  }

  return (
    <AuthContext.Provider value={value}>
      {loading ? (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 text-slate-600" role="status" aria-live="polite">
          <span className="h-6 w-6 rounded-full border-2 border-slate-200 border-t-primary animate-spin" aria-hidden="true" />
          <p className="text-sm font-medium">Restoring your session…</p>
        </div>
      ) : children}
    </AuthContext.Provider>
  )
}
