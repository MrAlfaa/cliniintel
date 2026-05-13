import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { ProtectedRoute } from './RouteGuards'
import { AuthContext, type AuthContextValue } from '../context/auth-context'

function renderWithAuth(ui: ReactNode, overrides?: Partial<AuthContextValue>) {
  const value: AuthContextValue = {
    currentUser: null,
    isLoading: false,
    isAuthenticated: false,
    signIn: async () => {
      throw new Error('not implemented')
    },
    register: async () => {
      throw new Error('not implemented')
    },
    refreshUser: async () => null,
    logout: async () => {},
    ...overrides,
  }

  return render(<AuthContext.Provider value={value}>{ui}</AuthContext.Provider>)
}

describe('ProtectedRoute', () => {
  it('redirects unauthenticated users to login', () => {
    renderWithAuth(
      <MemoryRouter initialEntries={['/app/analysis']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/app/analysis" element={<div>Analysis</div>} />
          </Route>
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('Login Screen')).toBeInTheDocument()
  })
})
