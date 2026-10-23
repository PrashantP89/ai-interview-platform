import { useEffect, useState } from 'react'
import { Button, Spinner } from '@fluentui/react-components'
import { Link, useNavigate } from 'react-router'
import { getAttempt } from '../api/attempts'
import type { AttemptResponse } from '../api/attempts'

type AttemptPreparationProps = {
  attemptId: string
  problemId: string
  framework: string
  returnTo: string
}

export function AttemptPreparation({
  attemptId,
  problemId,
  framework,
  returnTo,
}: AttemptPreparationProps) {
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState<AttemptResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    getAttempt(attemptId, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return

        if (
          result.id !== attemptId ||
          result.problemId !== problemId ||
          result.framework !== framework
        ) {
          setError('This attempt does not match the selected challenge.')
          return
        }

        setAttempt(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Could not load this attempt. Check the backend and try again.')
        }
      })

    return () => controller.abort()
  }, [attemptId, problemId, framework])

  if (error) {
    return (
      <section>
        <h1>Unable to prepare workspace</h1>
        <p role="alert">{error}</p>
        <Link to={returnTo}>Back to problems</Link>
      </section>
    )
  }

  if (!attempt) {
    return <Spinner label="Loading your attempt…" />
  }

  return (
    <section>
      <h1>Your attempt has been created</h1>
      <p>Framework: {attempt.framework}</p>
      <p>
        Preview: execution and AI assistance are not connected.
        Your practice timer has not started.
      </p>

      <Button
        appearance="primary"
        onClick={() => {
          const query = new URLSearchParams({
            attemptId: attempt.id,
            framework: attempt.framework,
            returnTo,
          })

          navigate(`/practice/${attempt.problemId}/workspace?${query}`)
        }}
      >
        Open workspace preview
      </Button>
    </section>
  )
}