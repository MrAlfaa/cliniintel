import { startTransition, useState, useTransition, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { authHighlights } from '../data/auth'
import { useAuth } from '../context/useAuth'
import { AuthSplitLayout } from '../layouts/AuthSplitLayout'

interface SignUpFormState {
  fullName: string
  email: string
  institution: string
  password: string
}

export function SignUpPage() {
  const [form, setForm] = useState<SignUpFormState>({
    fullName: '',
    email: '',
    institution: '',
    password: '',
  })
  const [errors, setErrors] = useState<Partial<SignUpFormState>>({})
  const [isPending, startAuthTransition] = useTransition()
  const navigate = useNavigate()
  const { register } = useAuth()

  function validate() {
    const nextErrors: Partial<SignUpFormState> = {}

    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.'
    if (!form.email.trim()) nextErrors.email = 'Institutional email is required.'
    if (!form.institution.trim()) nextErrors.institution = 'Institution is required.'
    if (form.password.trim().length < 8) nextErrors.password = 'Use at least 8 characters.'

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!validate()) {
      return
    }

    startAuthTransition(async () => {
      await register(form.fullName, form.email, form.institution, form.password)
      startTransition(() => navigate('/login?signup=success'))
    })
  }

  return (
    <AuthSplitLayout
      eyebrow="Public route"
      title="Create an institutional account"
      subtitle="Signup collects profile details, creates the user in the backend, and then returns the user to login instead of auto-entering the product."
      heroHeadline="Backend-authenticated access to a chat-first clinical review workspace"
      heroCopy="This side explains the value proposition and redirect outcome so the auth flow is unambiguous before implementation."
      features={authHighlights}
    >
      <form className="grid gap-4" onSubmit={handleSubmit}>
        {[
          { key: 'email', label: 'Institutional email', icon: Mail, type: 'email', placeholder: 'name@institution.edu' },
          { key: 'fullName', label: 'Full name', icon: UserRound, type: 'text', placeholder: 'Dr. Maya Chen' },
          { key: 'institution', label: 'Institution', icon: Building2, type: 'text', placeholder: 'National Clinical Research Center' },
          { key: 'password', label: 'Password', icon: LockKeyhole, type: 'password', placeholder: 'At least 8 characters' },
        ].map(({ key, label, icon: Icon, type, placeholder }) => (
          <label key={key} className="grid gap-2 text-sm font-semibold text-ink-700">
            {label}
            <div className="relative">
              <Icon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type={type}
                autoComplete={key === 'password' ? 'new-password' : undefined}
                value={form[key as keyof SignUpFormState]}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
                className="focus-ring w-full rounded-2xl border border-ink-200 bg-white py-3.5 pl-11 pr-4 text-base text-ink-900 placeholder:text-ink-400"
                placeholder={placeholder}
              />
            </div>
            {errors[key as keyof SignUpFormState] ? (
              <span className="text-sm font-medium text-rose-600">{errors[key as keyof SignUpFormState]}</span>
            ) : null}
          </label>
        ))}

        <button
          type="submit"
          disabled={isPending}
          className="focus-ring mt-3 inline-flex items-center justify-center gap-2 rounded-full bg-clinical-900 px-5 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-clinical-800 disabled:cursor-not-allowed disabled:bg-ink-300"
        >
          {isPending ? 'Creating account...' : 'Create account'}
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          className="focus-ring inline-flex items-center justify-center rounded-full border border-ink-200 bg-white px-5 py-3.5 text-sm font-semibold text-ink-700 shadow-sm transition hover:border-ink-300 hover:bg-ink-50"
        >
          Sign up with SSO
        </button>
      </form>

      <p className="mt-8 text-sm text-ink-500">
        Already have access?{' '}
        <Link to="/login" className="font-semibold text-clinical-700 hover:text-clinical-800">
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  )
}
