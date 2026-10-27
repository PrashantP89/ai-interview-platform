import { useState } from 'react'
import { Button } from '@fluentui/react-components'
import type { TestCaseResult } from '../api/attempts'

function TestRow({ test }: { test: TestCaseResult }) {
  const failed = test.outcome === 'Failed'
  const [expanded, setExpanded] = useState(failed)
  const separator = test.name.lastIndexOf('.', test.name.indexOf('(') >= 0 ? test.name.indexOf('(') : test.name.length)
  const name = test.name.slice(separator + 1)
  const group = separator >= 0 ? test.name.slice(0, separator) : null
  const milliseconds = test.durationMilliseconds
  const duration = milliseconds === null ? '—' : milliseconds < 1 ? '<1 ms' : milliseconds < 1000 ? `${Math.round(milliseconds)} ms` : `${(milliseconds / 1000).toFixed(2)} s`

  return (
    <li className="test-case" data-outcome={test.outcome}>
      <Button appearance="subtle" className="test-case-toggle" aria-expanded={expanded}
        onClick={() => setExpanded((current) => !current)}>
        <span className="test-case-icon" aria-hidden="true">{test.outcome === 'Passed' ? '✓' : failed ? '✕' : '○'}</span>
        <span className="test-case-title"><span className="test-case-name">{name}</span>
          <span className="test-case-location">{test.sourceFile ? `${test.sourceFile}${test.sourceLine ? `:${test.sourceLine}` : ''}` : group}</span>
        </span>
        <span className="test-case-outcome">{test.outcome}</span>
        <span className="test-case-duration" title="Individual test duration, excluding build and container startup">{duration}</span>
        <span aria-hidden="true">{expanded ? '▾' : '▸'}</span>
      </Button>
      {expanded && <div className="test-case-detail">
        {test.errorMessage && <pre tabIndex={0} aria-label={`Error for ${name}`}>{test.errorMessage}</pre>}
        {test.stackTrace && <details><summary>Stack trace</summary><pre tabIndex={0}>{test.stackTrace}</pre></details>}
        {!test.errorMessage && !test.stackTrace && <p>{test.outcome === 'Passed' ? 'Test completed successfully.' : 'No additional details were included in the test report.'}</p>}
      </div>}
    </li>
  )
}

export function TestCaseList({ tests }: { tests: TestCaseResult[] }) {
  const sorted = [...tests].sort((left, right) => Number(right.outcome === 'Failed') - Number(left.outcome === 'Failed'))
  return <ul className="test-case-list" aria-label="Individual test results">
    {sorted.map((test, index) => <TestRow key={`${test.id}:${index}`} test={test} />)}
  </ul>
}
