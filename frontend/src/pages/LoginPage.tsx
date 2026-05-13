import { startTransition, useState, useTransition, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { authHighlights } from '../data/auth'
import { AuthSplitLayout } from '../layouts/AuthSplitLayout'
import { useAuth } from '../context/useAuth'
import { ApiError } from '../services/http'

interface FormState {
  email: string
  password: string
}

export function LoginPage() {
  const [form, setForm] = useState<FormState>({ email: '', password: '' })
  const [errors, setErrors] = useState<Partial<FormState>>({})
  const [authError, setAuthError] = useState<string | null>(null)
  const [isPending, startAuthTransition] = useTransition()
  const navigate = useNavigate()
  const location = useLocation()
  const { signIn } = useAuth()
  const signupSuccess = new URLSearchParams(location.search).get('signup') === 'success'

  function validate() {
    const nextErrors: Partial<FormState> = {}

    if (!form.email.trim()) {
      nextErrors.email = 'Institutional email is required.'
    }

    if (!form.password.trim()) {
      nextErrors.password = 'Password is required.'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!validate()) {
      return
    }

    setAuthError(null)

    startAuthTransition(async () => {
      try {
        await signIn(form.email, form.password)
        const target = (location.state as { from?: string } | null)?.from ?? '/app/analysis'
        startTransition(() => navigate(target))
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.code === 'INVALID_CREDENTIALS' || error.status === 401) {
            setAuthError('Incorrect email or password. Please try again.')
            return
          }
          setAuthError('ClinicalIntel could not reach the authentication service.')
          return
        }
        setAuthError('ClinicalIntel could not reach the authentication service.')
      }
    })
  }

  return (
    <AuthSplitLayout
      eyebrow="Public route"
      title="Sign in to ClinicalIntel"
      subtitle="The app should always open here when the user is not authenticated. Successful login goes directly to the chat workspace at /app/analysis."
      heroHeadline="Backend-authenticated access to a chat-first clinical review workspace"
      heroCopy="This side explains the value proposition and redirect outcome so the auth flow is unambiguous before implementation."
      features={authHighlights}
    >
      <form className="grid gap-5" onSubmit={handleSubmit}>
        {signupSuccess ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            Account created successfully. Sign in to continue to the ClinicalIntel chat workspace.
          </div>
        ) : null}

        {authError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {authError}
          </div>
        ) : null}

        <label className="grid gap-2 text-sm font-semibold text-ink-700">
          Institutional email
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => {
              setForm((current) => ({ ...current, email: event.target.value }))
              setAuthError(null)
            }}
            className="focus-ring rounded-2xl border border-ink-200 bg-white px-4 py-3.5 text-base text-ink-900 placeholder:text-ink-400"
            placeholder="name@institution.edu"
          />
          {errors.email ? <span className="text-sm font-medium text-rose-600">{errors.email}</span> : null}
        </label>

        <label className="grid gap-2 text-sm font-semibold text-ink-700">
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => {
              setForm((current) => ({ ...current, password: event.target.value }))
              setAuthError(null)
            }}
            className="focus-ring rounded-2xl border border-ink-200 bg-white px-4 py-3.5 text-base text-ink-900 placeholder:text-ink-400"
            placeholder="Enter your password"
          />
          {errors.password ? <span className="text-sm font-medium text-rose-600">{errors.password}</span> : null}
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="focus-ring mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-clinical-900 px-5 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-clinical-800 disabled:cursor-not-allowed disabled:bg-ink-300"
        >
          {isPending ? 'Signing in...' : 'Sign in'}
          <ArrowRight className="h-4 w-4" />
        </button>

      </form>

      <p className="mt-8 text-sm text-ink-500">
        Don&apos;t have an account?{' '}
        <Link to="/signup" className="font-semibold text-clinical-700 hover:text-clinical-800">
          Create an institutional account
        </Link>
      </p>
    </AuthSplitLayout>
  )
}
