import type { Problem } from "../data/problems";
import { Button, Card } from "@fluentui/react-components";

type ProblemCardProps = {
  problem: Problem;
  onChooseFramework: (problem: Problem) => void;
};

export function ProblemCard({ problem, onChooseFramework }: ProblemCardProps) {
  return (
    <article className="problem-card" aria-labelledby={`problem-${problem.id}`}>
    <Card
      appearance="filled"
      size="large"
      aria-labelledby={`problem-${problem.id}`}
    >
      <div className="problem-card-heading">
        <h2 id={`problem-${problem.id}`}>{problem.title}</h2>

        <p className="problem-meta">
          {problem.frameworks.length} frameworks · {problem.category} ·{" "}
          {problem.recommendedMinutes} min recommended
        </p>
      </div>

      <div className="problem-card-body">
        <p>{problem.description}</p>

        <Button
          appearance="secondary"
          size="medium"
          onClick={() => onChooseFramework(problem)}
          aria-label={`Choose framework for ${problem.title}`}
        >
          Choose framework
        </Button>
      </div>
    </Card>
    </article>
  );
}
