import {apiRequest} from "./client";

export type CreateAttemptRequest = { 
    problemId: string;
    framework: string;
}

export type AttemptResponse = {
    id: string;
    problemId: string;
    framework: string;
 
    createdAt: string;
 
}

export type LatestAttemptResponse = {
  attempt: AttemptResponse | null
}

export function getLatestAttemptsPerProblem(
  signal?: AbortSignal,
): Promise<AttemptResponse[]> {
  return apiRequest<AttemptResponse[]>(
    '/api/attempts/latest-per-problem',
    { cache: 'no-store', signal },
  )
}

export function getLatestAttempt(
  problemId: string,
  signal?: AbortSignal,
): Promise<LatestAttemptResponse> {
  const query = new URLSearchParams({ problemId })

  return apiRequest<LatestAttemptResponse>(
    `/api/attempts/latest?${query}`,
    { cache: 'no-store', signal },
  )
}

export function createAttempt(request: CreateAttemptRequest): Promise<AttemptResponse> {
    return apiRequest<AttemptResponse>('/api/attempts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
    });
}
export function getAttempt(
  id: string,
  signal?: AbortSignal,
): Promise<AttemptResponse> {
  return apiRequest<AttemptResponse>(
    `/api/attempts/${encodeURIComponent(id)}`,
    { signal },
  )
}

export type AttemptFileResponse = {
  path: string
}

export type TestCaseResult = {
  id: string
  name: string
  outcome: string
  durationMilliseconds: number | null
  errorMessage: string | null
  stackTrace: string | null
  sourceFile: string | null
  sourceLine: number | null
}

export type TestRunResponse = {
  id: string
  attemptId: string
  status: 'Passed' | 'Failed' | 'BuildFailed' | 'TimedOut' | 'RunnerError' | 'Canceled' | 'NoTests' | 'Busy'
  passed: number | null
  failed: number | null
  total: number | null
  output: string
  tests?: TestCaseResult[] | null
}

export function runAttemptTests(id: string, signal?: AbortSignal): Promise<TestRunResponse> {
  return apiRequest<TestRunResponse>(
    `/api/attempts/${encodeURIComponent(id)}/test-runs`,
    { method: 'POST', signal },
  )
}

export type AttemptFileContentResponse = {
  path: string
  content: string
}

export type SaveAttemptFileRequest = {
  path: string
  content: string
}

export function saveAttemptFile(
  id: string,
  request: SaveAttemptFileRequest,
): Promise<AttemptFileContentResponse> {
  return apiRequest<AttemptFileContentResponse>(
    `/api/attempts/${encodeURIComponent(id)}/files/content`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    },
  )
}

export function getAttemptFile(
  id: string,
  path: string,
  signal?: AbortSignal,
): Promise<AttemptFileContentResponse> {
  const query = new URLSearchParams({ path })
  return apiRequest<AttemptFileContentResponse>(
    `/api/attempts/${encodeURIComponent(id)}/files/content?${query}`,
    { signal },
  )
}

export function getAttemptFiles(
  id: string,
  signal?: AbortSignal,
): Promise<AttemptFileResponse[]> {
  return apiRequest<AttemptFileResponse[]>(
    `/api/attempts/${encodeURIComponent(id)}/files`,
    { signal },
  )
}
