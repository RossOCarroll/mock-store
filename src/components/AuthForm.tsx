import { useState, type FormEvent } from 'react'
import { useAuth } from '../hooks/useAuth.ts'
import { getErrorMessage } from '../utils/getErrorMessage.ts'
import Field from './Field.tsx'
import './AuthForm.css'

const MIN_PASSWORD_LENGTH = 8

// Log in / create account form. The page showing it reacts to useAuth() once the customer is logged in.
function AuthForm() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setIsBusy] = useState(false)
  const [confirmationEmail, setConfirmationEmail] = useState('')
  const isSignup = mode === 'signup'

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setIsBusy(true)
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(email, password)
        if (needsConfirmation) setConfirmationEmail(email)
      } else {
        await signIn(email, password)
      }
    } catch (cause) {
      setError(getErrorMessage(cause))
    } finally {
      setIsBusy(false)
    }
  }

  if (confirmationEmail) {
    return (
      <p className="auth-form" role="status" data-testid="auth-confirm">
        Check {confirmationEmail} for a link to confirm your account, then come back here to log in.
      </p>
    )
  }

  return (
    <form className="auth-form" onSubmit={onSubmit} data-testid="auth-form">
      <Field
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        data-testid="auth-email"
      />
      <Field
        label="Password"
        type="password"
        autoComplete={isSignup ? 'new-password' : 'current-password'}
        minLength={isSignup ? MIN_PASSWORD_LENGTH : undefined}
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        data-testid="auth-password"
      />
      {isSignup && <p className="form-hint">At least {MIN_PASSWORD_LENGTH} characters.</p>}
      {error && (
        <p className="form-error" role="alert" data-testid="auth-error">
          {error}
        </p>
      )}
      <button type="submit" className="button" disabled={isBusy} data-testid="auth-submit">
        {isSignup ? 'Create account' : 'Log in'}
      </button>
      <button
        type="button"
        className="text-button"
        onClick={() => {
          setMode(isSignup ? 'login' : 'signup')
          setError('')
        }}
        data-testid="auth-switch"
      >
        {isSignup ? 'Already have an account? Log in' : 'New here? Create an account'}
      </button>
    </form>
  )
}

export default AuthForm
