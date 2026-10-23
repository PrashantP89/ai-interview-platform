import { Button } from '@fluentui/react-components'
import type { Problem } from '../data/problems'

type WorkspacePreparationProps = {
  problem: Problem
  framework: string
  onBack: () => void
}

export function WorkspacePreparation({
  problem,
  framework,
  onBack,
}: WorkspacePreparationProps) {
  return (
    <section aria-labelledby="preparation-heading">
      <Button className="back-button" appearance="secondary" onClick={onBack}>
        ← Back to framework selection
      </Button>

      <h1 id="preparation-heading">Workspace preparation</h1>

      <h2>{problem.title}</h2>
      <p>Framework: {framework}</p>

      <p role="status">
        Demo preparation screen. No environment has been started.
      </p>

      <p>Your practice timer has not started.</p>
    </section>
  )
}