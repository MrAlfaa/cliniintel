import { useCallback, useEffect, useState, type PropsWithChildren } from 'react'
import type { User } from '../types/models'
import { AuthContext, type AuthContextValue } from './auth-context'
import { fetchCurrentUser, logoutFromBackend, signInWithBackend, signUpWithBackend } from '../services/authApi'
import { ApiError } from '../services/http'

export function AuthProvider({ children }: PropsWithChildren) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    try {
      const nextUser = await fetchCurrentUser()
      setCurrentUser(nextUser)
      return nextUser
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setCurrentUser(null)
        return null
      }
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const value: AuthContextValue = {
    currentUser,
    isLoading,
    isAuthenticated: currentUser !== null,
    signIn: async (email, password) => {
      const user = await signInWithBackend(email, password)
      setCurrentUser(user)
      return user
    },
    register: async (name, email, institution, password) => {
      const user = await signUpWithBackend(name, email, institution, password)
      return user
    },
    refreshUser,
    logout: async () => {
      try {
        await logoutFromBackend()
      } finally {
        setCurrentUser(null)
      }
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
