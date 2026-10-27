const API_BASE_URL = 'http://localhost:5080'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number) {
    super(`API request failed: HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {...options,credentials: 'include'});

  if (!response.ok) {
    throw new ApiError(response.status);
  }

  if (response.status === 204) {
  return undefined as T
}

  return response.json() as Promise<T>
}