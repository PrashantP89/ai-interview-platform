import { useEffect, useRef, useState } from 'react'
import { Button, Spinner } from '@fluentui/react-components'
import { runAttemptTests } from '../api/attempts'
import { TestCaseList } from './TestCaseList'
import type { TestRunResponse } from '../api/attempts'

type TestResultsPanelProps = {
  attemptId: string
  hasUnsavedWork: boolean
  savedRevision: number
}

const statusLabels: Record<TestRunResponse['status'], string> = {
  Passed: 'Tests passed',
  Failed: 'Tests failed',
  BuildFailed: 'Build failed — tests did not run',
  TimedOut: 'Run exceeded its time limit',
  RunnerError: 'Test execution could not complete',
  Canceled: 'Run canceled',
  NoTests: 'No tests were found',
  Busy: 'Another run is already in progress',
}

export function TestResultsPanel({ attemptId, hasUnsavedWork, savedRevision }: TestResultsPanelProps) {
  const [isRunning, setIsRunning] = useState(false)
  const [outputOpen, setOutputOpen] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<{ data: TestRunResponse; revision: number } | null>(null)
  const requestRef = useRef<AbortController | null>(null)

  useEffect(() => () => requestRef.current?.abort(), [])

  async function handleRun() {
    if (hasUnsavedWork || requestRef.current) return
    const controller = new AbortController()
    requestRef.current = controller
    const revisionAtStart = savedRevision
    setIsRunning(true)
    setError(null)
    try {
      const data = await runAttemptTests(attemptId, controller.signal)
      if (!controller.signal.aborted) {
        if (data.attemptId !== attemptId) throw new Error('Unexpected attempt in test response.')
        setResult({ data, revision: revisionAtStart })
        setOutputOpen(!data.tests?.length)
      }
    } catch (exception) {
      if (!controller.signal.aborted) {
        const detail = exception instanceof Error ? exception.message : 'Request failed.'
        setError(`Could not run tests. ${detail} Check that the backend and Docker are running.`)
      }
    } finally {
      if (!controller.signal.aborted) setIsRunning(false)
      if (requestRef.current === controller) requestRef.current = null
    }
  }

  const isOutdated = result !== null && (result.revision !== savedRevision || hasUnsavedWork)

  return (
    <section className="test-results-panel" aria-labelledby="tests-heading">
      <div className="test-results-toolbar">
        <h2 id="tests-heading">Tests / Output</h2>
        <Button appearance="primary" disabled={hasUnsavedWork || isRunning} onClick={handleRun}>
          {isRunning ? 'Running tests…' : 'Run tests'}
        </Button>
      </div>
      {hasUnsavedWork && <p>Save all edited files, or discard their changes, before running tests.</p>}
      {isRunning && <Spinner label="Running saved code in Docker. This can take up to two minutes." />}
      {error && <p role="alert">{error}</p>}
      {!result && !isRunning && !error && <p>No tests have been run in this view yet.</p>}
      {result && (
        <div className="test-run-result" data-status={result.data.status}>
          <p className="test-run-summary" role="status">
            {isRunning ? 'Previous run: ' : ''}{statusLabels[result.data.status]}
          </p>
          {isOutdated && <p className="test-results-outdated">Code has changed since this run. Save and run tests again for current results.</p>}
          {result.data.passed !== null && result.data.failed !== null && result.data.total !== null && (
            <div className="test-counts" aria-label="Test counts">
              <span className="test-count-passed"><span aria-hidden="true">✓</span> {result.data.passed} passed</span>
              <span className="test-count-failed"><span aria-hidden="true">✕</span> {result.data.failed} failed</span>
              <span className="test-count-total">{result.data.total} total</span>
            </div>
          )}
          <p className="test-run-note">Results apply to the saved-file snapshot taken for this run.</p>
          {!!result.data.tests?.length && <TestCaseList key={result.data.id} tests={result.data.tests} />}
          <Button className="test-output-label" appearance="subtle" aria-expanded={outputOpen}
            aria-controls="test-output-log" onClick={() => setOutputOpen((open) => !open)}>
            {outputOpen ? '▾' : '▸'} Full runner output
          </Button>
          {outputOpen && <pre id="test-output-log" tabIndex={0} aria-label="Build and test output">{result.data.output || 'No output was returned.'}</pre>}
        </div>
      )}
    </section>
  )
}
