import { useId, useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { signIn, signUp, type AuthUser } from '@/backend'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type AuthMode = 'sign-in' | 'sign-up'

interface AuthFormProps {
  readonly onAuthenticated: (user: AuthUser) => void
  readonly className?: string
}

export function AuthForm({ onAuthenticated, className }: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const passwordId = useId()

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setPending(true)
    setStatus(null)
    if (mode === 'sign-in') {
      const result = await signIn({ email, password })
      setPending(false)
      if (result.error !== null) {
        setStatus(result.error)
        return
      }
      onAuthenticated(result.data)
      return
    }
    const result = await signUp({ email, password, name })
    setPending(false)
    if (result.error !== null) {
      setStatus(result.error)
      return
    }
    if (!result.data.user) {
      setStatus('Check your email to verify the account, then sign in.')
      return
    }
    onAuthenticated(result.data.user)
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div
        role="tablist"
        aria-label="Account mode"
        className="grid grid-cols-2 gap-1 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'sign-in'}
          onClick={() => setMode('sign-in')}
          className={cn(
            'min-h-[44px] rounded-sm border-[1.5px] px-3 font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
            mode === 'sign-in'
              ? 'border-highway-green bg-ticket-surface text-ink-primary'
              : 'border-transparent bg-transparent text-ink-secondary hover:text-ink-primary',
          )}
        >
          Sign in
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'sign-up'}
          onClick={() => setMode('sign-up')}
          className={cn(
            'min-h-[44px] rounded-sm border-[1.5px] px-3 font-label text-label-md transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green',
            mode === 'sign-up'
              ? 'border-highway-green bg-ticket-surface text-ink-primary'
              : 'border-transparent bg-transparent text-ink-secondary hover:text-ink-primary',
          )}
        >
          Create account
        </button>
      </div>

      <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
        {mode === 'sign-up' && (
          <label className="flex flex-col gap-1 font-label text-label-md text-ink-primary">
            Full name
            <Input
              type="text"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Jordan Davis"
              className="h-11 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-3 text-body-md focus-visible:border-highway-green focus-visible:ring-2 focus-visible:ring-highway-green/30"
            />
          </label>
        )}

        <label className="flex flex-col gap-1 font-label text-label-md text-ink-primary">
          Email
          <Input
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="h-11 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas px-3 text-body-md focus-visible:border-highway-green focus-visible:ring-2 focus-visible:ring-highway-green/30"
          />
        </label>

        <div className="flex flex-col gap-1">
          <label
            htmlFor={passwordId}
            className="font-label text-label-md text-ink-primary"
          >
            Password
          </label>
          <span className="relative flex items-center">
            <Input
              id={passwordId}
              type={showPassword ? 'text' : 'password'}
              name="password"
              required
              minLength={8}
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              className="h-11 rounded-lg border-[1.5px] border-crisp-border bg-atlas-canvas py-2 pl-3 pr-11 text-body-md focus-visible:border-highway-green focus-visible:ring-2 focus-visible:ring-highway-green/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-1 inline-flex size-10 items-center justify-center rounded-sm text-ink-secondary hover:text-ink-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </span>
        </div>

        {status && (
          <p
            role="status"
            className="rounded-lg border-[1.5px] border-rest-marigold/30 bg-rest-marigold-container p-2.5 text-body-sm text-on-rest-marigold-container"
          >
            {status}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border-[1.5px] border-highway-green bg-highway-green px-4 font-label text-label-lg text-white transition-opacity duration-120 hover:opacity-90 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highway-green focus-visible:ring-offset-2"
        >
          {pending ? 'Working…' : mode === 'sign-in' ? 'Sign in' : 'Create free account'}
        </button>
      </form>
    </div>
  )
}
