import type { User } from '../types/models'
import { requestJson } from './http'

type AuthPayload = {
  user: User
}

export async function signInWithBackend(email: string, password: string) {
  const payload = await requestJson<AuthPayload>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return payload.user
}

export async function signUpWithBackend(fullName: string, email: string, institution: string, password: string) {
  const payload = await requestJson<AuthPayload>('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({
      full_name: fullName,
      email,
      institution,
      password,
    }),
  })
  return payload.user
}

export async function fetchCurrentUser() {
  const payload = await requestJson<AuthPayload>('/api/auth/me', {
    method: 'GET',
  })
  return payload.user
}

export async function logoutFromBackend() {
  await requestJson<{ ok: boolean }>('/api/auth/logout', {
    method: 'POST',
    body: JSON.stringify({}),
  })
}
