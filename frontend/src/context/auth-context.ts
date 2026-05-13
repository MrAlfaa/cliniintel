import { createContext } from 'react'
import type { User } from '../types/models'

export interface AuthContextValue {
  currentUser: User | null
  isLoading: boolean
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<User>
  register: (name: string, email: string, institution: string, password: string) => Promise<User>
  refreshUser: () => Promise<User | null>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined)
