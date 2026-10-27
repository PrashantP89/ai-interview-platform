import type { Problem } from "../data/problems";
import { problems } from "../data/problems";
import { ProblemCard } from "./ProblemCard";
import { useNavigate, useSearchParams } from "react-router";
import { useEffect, useState } from 'react'
import { getLatestAttemptsPerProblem } from '../api/attempts'
import type { AttemptResponse } from '../api/attempts'
import {
  Button,
  Dropdown,
  Input,
  Option,
} from '@fluentui/react-components'
const frameworkOptions = [...new Set(problems.flatMap((problem) => problem.frameworks))]
type PracticeCatalogProps = {
  userId: string | null;
  onChooseFramework: (problem: Problem) => void;
};

export function PracticeCatalog({ onChooseFramework, userId }: PracticeCatalogProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate()
  const [savedAttempts, setSavedAttempts] = useState<{
    userId: string
    attempts: AttemptResponse[]
    error: string | null
  } | null>(null)

  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()

    getLatestAttemptsPerProblem(controller.signal)
      .then((attempts) => {
        if (!controller.signal.aborted) {
          setSavedAttempts({ userId, attempts, error: null })
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSavedAttempts({
            userId,
            attempts: [],
            error: 'Could not load saved attempts. Check the backend and reload.',
          })
        }
      })

    return () => controller.abort()
  }, [userId])

  const currentSaved = userId && savedAttempts?.userId === userId
    ? savedAttempts : null
  const attemptsByProblem = new Map(
    (currentSaved?.attempts ?? []).map((attempt) => [attempt.problemId, attempt]),
  )
  const query = searchParams.get('q') ?? '';
  const requestedTaskType = searchParams.get('type');
  const taskType = requestedTaskType === 'Backend' || requestedTaskType === 'Full-stack'
    ? requestedTaskType : 'all';
  const requestedFramework = searchParams.get('framework');
  const framework = requestedFramework && frameworkOptions.includes(requestedFramework)
    ? requestedFramework : 'all';
  const normalizedQuery = query.trim().toLowerCase();

  function updateFilter(key: 'q' | 'type' | 'framework', value: string) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (value === '' || (key !== 'q' && value === 'all')) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
      return next;
    }, { replace: true });
  }

  function resetFilters() {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('q');
      next.delete('type');
      next.delete('framework');
      return next;
    }, { replace: true });
  }
  const visibleProblems = problems.filter((problem) => {
    const searchableText =
    `${problem.title} ${problem.description}`.toLowerCase()

  const matchesSearch = searchableText.includes(normalizedQuery)
  const matchesTaskType =
    taskType === 'all' || problem.category === taskType

  const matchesFramework = framework === 'all' || problem.frameworks.includes(framework)
  return matchesSearch && matchesTaskType && matchesFramework
  });
  return (
    <section aria-labelledby="catalog-heading">
      <h1 id="catalog-heading">Choose your next practice</h1>

      <p>Real projects. AI collaboration. Engineering judgment.</p>
      <div className="catalog-toolbar">
      <Input
        className="catalog-search"
        type="search"
        size="large"
        aria-label="Search problems"
        placeholder="Search problems"
        contentBefore={
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
            <path d="m15.5 15.5 4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        }
        value={query}
        onChange={(_event, data) => updateFilter('q', data.value)}
      />
      <Dropdown
        className="catalog-framework-filter"
        aria-label="Filter by framework"
        value={framework === 'all' ? 'All frameworks' : framework}
        selectedOptions={[framework]}
        onOptionSelect={(_event, data) => {
          if (data.optionValue) updateFilter('framework', data.optionValue)
        }}
      >
        <Option value="all">All frameworks</Option>
        {frameworkOptions.map((option) => (
          <Option key={option} value={option}>{option}</Option>
        ))}
      </Dropdown>
      <Dropdown
    className="catalog-task-filter"
    aria-label="Filter by task type"
    value={taskType === 'all' ? 'All task types' : taskType}
    selectedOptions={[taskType]}
    onOptionSelect={(_event, data) => {
      if (data.optionValue) {
        updateFilter('type', data.optionValue)
      }
    }}
  >
    <Option value="all">All task types</Option>
    <Option value="Backend">Backend</Option>
    <Option value="Full-stack">Full-stack</Option>
  </Dropdown>
      </div>
      <p className="catalog-count" role="status">
        {visibleProblems.length}{" "}
        {visibleProblems.length === 1 ? "problem" : "problems"}
      </p>
      {(query !== '' || taskType !== 'all' || framework !== 'all') && (
        <Button className="catalog-reset" appearance="subtle" onClick={resetFilters}>
          Reset filters
        </Button>
      )}

      {userId && !currentSaved && <p role="status">Checking saved practice…</p>}
      {currentSaved?.error && <p role="alert">{currentSaved.error}</p>}

      <div className="problem-list">
        {visibleProblems.map((problem) => (
          <ProblemCard
            key={problem.id}
            problem={problem}
            onChooseFramework={onChooseFramework}
            resumeAttempt={attemptsByProblem.get(problem.id)}
            onResume={(attempt) => {
              const filters = searchParams.toString()
              const query = new URLSearchParams({
                attemptId: attempt.id,
                framework: attempt.framework,
                returnTo: filters ? `/practice?${filters}` : '/practice',
              })
              navigate(`/practice/${encodeURIComponent(attempt.problemId)}/workspace?${query}`)
            }}
          />
        ))}
      </div>

      {visibleProblems.length === 0 && (
        <div className="catalog-empty">
          <h2>No matching problems</h2>
          <p>Try another search or reset your filters to see all problems.</p>
          <Button appearance="secondary" onClick={resetFilters}>
            Reset filters
          </Button>
        </div>
      )}

      <small>More practice workspaces are on the way.</small>
    </section>
  );
}
