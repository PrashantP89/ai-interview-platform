const API_BASE_URL = 'http://localhost:5080'

export async function apiRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, options)

  if (!response.ok) {
    throw new Error(`API request failed: HTTP ${response.status}`)
  }

  return response.json() as Promise<T>
}