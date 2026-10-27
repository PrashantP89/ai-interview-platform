import { useState } from 'react'
import { Button, Field, Input, Spinner } from '@fluentui/react-components'
import { Link, useNavigate } from 'react-router'
import { register } from '../api/auth'

export function RegisterPage() {
  const navigate = useNavigate()

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    if (isSubmitting) return

    setError(null)

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setIsSubmitting(true)

    try {
      await register({
        email: email.trim(),
        password,
        displayName: displayName.trim() || null,
      })

      setPassword('')
      setConfirmPassword('')
      navigate('/login?registered=1', { replace: true })
    } catch {
      setError(
        'Could not create your account. The email may already be registered, or the password may not meet the requirements.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-mark" aria-hidden="true">[ / ]</div>
      <h1>Create your account</h1>
      <p>Save your work and continue practicing later.</p>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit()
        }}
      >
        <Field label="Display name">
          <Input
            autoComplete="nickname"
            maxLength={80}
            value={displayName}
            onChange={(_event, data) => setDisplayName(data.value)}
            disabled={isSubmitting}
          />
        </Field>

        <Field label="Email" required>
          <Input
            type="email"
            autoComplete="username"
            maxLength={254}
            value={email}
            onChange={(_event, data) => setEmail(data.value)}
            disabled={isSubmitting}
            required
          />
        </Field>

        <Field
          label="Password"
          hint="Use 12–128 characters with uppercase, lowercase, a number, and a symbol."
          required
        >
          <Input
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            value={password}
            onChange={(_event, data) => setPassword(data.value)}
            disabled={isSubmitting}
            required
          />
        </Field>

        <Field label="Confirm password" required>
          <Input
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(_event, data) => setConfirmPassword(data.value)}
            disabled={isSubmitting}
            required
          />
        </Field>

        {error && <p role="alert">{error}</p>}
        {isSubmitting && <Spinner size="tiny" label="Creating account…" />}

        <Button
          type="submit"
          appearance="primary"
          disabled={isSubmitting}
        >
          Create account
        </Button>
      </form>

      <p>Already registered? <Link to="/login">Sign in</Link></p>
    </section>
  )
}
