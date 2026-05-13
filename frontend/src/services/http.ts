const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000'

export class ApiError extends Error {
  status?: number
  code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    let message = 'ClinicalIntel request failed.'
    let code: string | undefined

    try {
      const payload = (await response.json()) as { error?: { code?: string; message?: string } }
      message = payload.error?.message ?? message
      code = payload.error?.code
    } catch {
      // Fall back to the default message when parsing fails.
    }

    throw new ApiError(message, response.status, code)
  }

  return (await response.json()) as T
}

export { apiBaseUrl }
