import type { Challenge } from '../data/ordersApiChallenge'

type TaskPanelProps = {
  challenge: Challenge
}

export function TaskPanel({ challenge }: TaskPanelProps) {
  return (
    <section className="task-panel" aria-labelledby="task-heading">
      <p className="task-framework">{challenge.framework}</p>

      <h2 id="task-heading">{challenge.title}</h2>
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
    </section>
  )
}