import { Button, Card, Radio, RadioGroup } from '@fluentui/react-components'
import type { Problem } from '../data/problems'

const frameworkDetails: Record<string, { language: string; description: string }> = {
  'Node.js': {
    language: 'JavaScript',
    description: 'Work with Express routes and the Node.js ecosystem.',
  },
  Django: {
    language: 'Python',
    description: 'Work with Django REST Framework and Python.',
  },
  'ASP.NET Core': {
    language: 'C#',
    description: 'Work with ASP.NET Core Web API and .NET.',
  },
}

type FrameworkSelectionProps = {
  problem: Problem
  selectedFramework: string
  isStarting: boolean
startError: string | null
  onFrameworkChange: (framework: string) => void
  onBack: () => void
  onStart: (framework: string) => void
}

export function FrameworkSelection({
  problem, selectedFramework, isStarting, startError, onFrameworkChange, onBack, onStart,
}: FrameworkSelectionProps) {
  return (
    <section className="framework-selection" aria-labelledby="framework-heading">
      <Button className="back-button" appearance="subtle" onClick={onBack} disabled={isStarting}>
        ← Back to problems
      </Button>

      <div className="setup-intro">
        <p className="setup-eyebrow">PRACTICE SETUP</p>
        <h1 id="framework-heading">Choose your framework</h1>
        <p>Same engineering challenge. Practice in the stack you know.</p>
      </div>

      <Card className="setup-summary" appearance="filled" size="large">
        <div>
          <h2>{problem.title}</h2>
          <p>{problem.description}</p>
        </div>
        <span className="setup-duration">{problem.category} · {problem.recommendedMinutes} min recommended</span>
      </Card>

      <fieldset className="framework-fieldset">
        <legend id="framework-options-label">Available frameworks for this problem</legend>
        <RadioGroup
          disabled={isStarting}
          className="framework-options"
          aria-labelledby="framework-options-label"
          value={selectedFramework}
          onChange={(_event, data) => onFrameworkChange(data.value)}
        >
          {problem.frameworks.map((framework) => (
            <Radio
              disabled={isStarting}
              className="framework-option"
              key={framework}
              value={framework}
              label={
                <span className="framework-content">
                  <span className="framework-language">{frameworkDetails[framework]?.language}</span>
                  <span className="framework-name">{framework}</span>
                  <span className="framework-description">{frameworkDetails[framework]?.description}</span>
                </span>
              }
              input={{ style: { inset: 0, width: '100%', height: '100%', cursor: 'pointer' } }}
            />
          ))}
        </RadioGroup>
      </fieldset>

      <div className="setup-next-step">
        <div>
          <h2>Ready to practice with {selectedFramework}?</h2>
          <p>Your framework is fixed for this attempt. You can try another stack in a new session.</p>
        </div>
        <Button
  size="large"
  appearance="primary"
  disabled={!selectedFramework || isStarting}
  onClick={() => onStart(selectedFramework)}
>
  {isStarting
    ? 'Creating attempt…'
    : `Start with ${selectedFramework} →`}
</Button>
      </div>
      {startError && <p role="alert">{startError}</p>}
      <p className="setup-timing">
        Recommended duration: {problem.recommendedMinutes} minutes. You can continue afterward.
        Your timer starts only when the workspace is ready.
      </p>
    </section>
  )
}
