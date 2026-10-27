import type { Problem } from '../data/problems'
import { Badge, Button, Card } from '@fluentui/react-components'
import { ArrowRightRegular } from '@fluentui/react-icons'
import type { AttemptResponse } from '../api/attempts'

type ProblemCardProps = {
  problem: Problem
  onChooseFramework: (problem: Problem) => void
  resumeAttempt?: AttemptResponse
  onResume?: (attempt: AttemptResponse) => void
}

export function ProblemCard({ problem, onChooseFramework, resumeAttempt, onResume }: ProblemCardProps) {
  const available = Boolean(problem.availableFrameworks?.length)
  const canResume = available && resumeAttempt && onResume

  return (
    <article className="problem-card" data-available={available} aria-labelledby={`problem-${problem.id}`}>
      <Card appearance="filled" size="large" className="catalog-problem-card">
        <div className="problem-card-content">
          <div className="problem-title-line">
            <h2 id={`problem-${problem.id}`}>{problem.title}</h2>
            {!available && <Badge appearance="tint" color="subtle">Coming soon</Badge>}
            {canResume && <Badge appearance="tint" color="informative">In progress</Badge>}
          </div>
          <p className="problem-description">{problem.description}</p>
          <div className="problem-compact-meta" aria-label={available ? 'Available frameworks and task details' : 'Planned frameworks and task details'}>
            <div className="problem-framework-badges">
            {(available ? problem.availableFrameworks : problem.frameworks)?.map((framework) => (
              <Badge key={framework} appearance="tint" color="subtle">{framework}</Badge>
            ))}
            </div>
            <span className="problem-task-details">{problem.category} · {problem.recommendedMinutes} min recommended</span>
          </div>
        </div>
        {available && (
          <div className="problem-card-actions">
            {canResume && (
              <Button appearance="primary" icon={<ArrowRightRegular />} iconPosition="after" onClick={() => onResume(resumeAttempt)} aria-label={`Resume ${problem.title}`}>Resume</Button>
            )}
            <Button appearance={canResume ? 'subtle' : 'primary'} icon={canResume ? undefined : <ArrowRightRegular />} iconPosition="after" onClick={() => onChooseFramework(problem)} aria-label={`${canResume ? 'Start a new attempt for' : 'Start practice for'} ${problem.title}`}>
              {canResume ? 'Start new' : 'Start practice'}
            </Button>
          </div>
        )}
      </Card>
    </article>
  )
}
