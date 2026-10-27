import { useState } from 'react'
import {
  Button,
  Field,
  Input,
  Spinner,
} from '@fluentui/react-components'
import { login } from '../api/auth'
import type { AuthUser } from '../api/auth'
import { Link, useSearchParams } from 'react-router'

type LoginPageProps = {
  onSignedIn: (user: AuthUser) => void
}

export function LoginPage({ onSignedIn }: LoginPageProps) {
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const user = await login({
        email: email.trim(),
        password,
      })

      setPassword('')
      onSignedIn(user)
    } catch {
      setError(
        'Unable to sign in. Check your credentials and try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-mark" aria-hidden="true">[ / ]</div>
      <h1>Welcome back</h1>
      <p>Sign in to continue your practice.</p>

      {searchParams.get('registered') === '1' && (
        <p role="status">Account created. You can now sign in.</p>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit()
        }}
      >
        <Field label="Email" required>
          <Input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(_event, data) => setEmail(data.value)}
            disabled={isSubmitting}
            required
          />
        </Field>

        <Field label="Password" required>
          <Input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(_event, data) => setPassword(data.value)}
            disabled={isSubmitting}
            required
          />
        </Field>

        {error && <p role="alert">{error}</p>}

        {isSubmitting && <Spinner size="tiny" label="Signing in…" />}

        <Button
          type="submit"
          appearance="primary"
          disabled={isSubmitting}
        >
          Sign in
        </Button>
      </form>
      <p>New here? <Link to="/register">Create an account</Link></p>
    </section>
  )
}
