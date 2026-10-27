import type { Challenge } from '../data/ordersApiChallenge'
import { Badge } from '@fluentui/react-components'

type TaskPanelProps = {
  challenge: Challenge
}

export function TaskPanel({ challenge }: TaskPanelProps) {
  return (
    <article className="task-panel issue-brief" aria-labelledby="task-heading">
      <header className="issue-brief-header"><span className="issue-status-dot" aria-hidden="true" /> Issue</header>
      <div className="issue-brief-body">
      <p className="issue-eyebrow">Practice challenge · Bug fix</p>
      <h2 id="task-heading">{challenge.title}</h2>
      <div className="issue-metadata" aria-label="Challenge details">
        <Badge appearance="tint" color="informative">{challenge.framework}</Badge>
        <Badge appearance="outline">Backend</Badge>
        <Badge appearance="outline">45 min recommended</Badge>
      </div>
      <p>{challenge.summary}</p>

      <h3>Your task</h3>
      <ul>
        {challenge.requirements.map((requirement) => (
          <li key={requirement}>{requirement}</li>
        ))}
      </ul>

      <h3>Acceptance criteria</h3>
      <ul>
        {challenge.acceptanceCriteria.map((criterion) => (
          <li key={criterion}>{criterion}</li>
        ))}
      </ul>
      {challenge.example && <>
        <h3>Example requests</h3>
        <pre className="issue-example" tabIndex={0} aria-label="Example API requests"><code>{challenge.example}</code></pre>
      </>}
      {challenge.notes && <>
        <h3>Notes</h3>
        <ul>{challenge.notes.map((note) => <li key={note}>{note}</li>)}</ul>
      </>}
      <aside className="issue-checks" aria-labelledby="issue-checks-heading">
        <h3 id="issue-checks-heading">How to check your work</h3>
        <p>Save your changes, then choose <strong>Run tests</strong>. This runs the tests in your saved repository, including tests you add or change.</p>
        <p>The starter includes failing behavior. Use the output to investigate and verify your fix.</p>
      </aside>
      </div>
    </article>
  )
}
