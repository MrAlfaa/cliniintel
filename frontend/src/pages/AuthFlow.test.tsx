import { describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { LoginPage } from './LoginPage'
import { AuthProvider } from '../context/AuthContext'

describe('LoginPage', () => {
  it('shows validation when submitted empty', async () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <LoginPage />
        </MemoryRouter>
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/Institutional email is required/i)).toBeInTheDocument()
    expect(await screen.findByText(/Password is required/i)).toBeInTheDocument()
  })
})
