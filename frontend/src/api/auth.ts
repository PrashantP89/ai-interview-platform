import {apiRequest} from './client'

export type AuthUser={
    id:string
    email:string
    displayName:string|null
}

type LoginRequest={
    email:string
    password:string
}

type RegisterRequest = LoginRequest & {
  displayName: string | null
}


async function authPost<T>(
  path: string,
  body?: LoginRequest | RegisterRequest,
): Promise<T> {
  const { token } = await apiRequest<{ token: string }>(
    '/api/auth/csrf',
    { cache: 'no-store' },
  )

  return apiRequest<T>(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': token,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function register(request: RegisterRequest) {
  return authPost<AuthUser>('/api/auth/register', request)
}

export function login(request: LoginRequest) {
  return authPost<AuthUser>('/api/auth/login', request)
}

export function getCurrentUser(signal?: AbortSignal) {
  return apiRequest<AuthUser>('/api/auth/me', {
    cache: 'no-store',
    signal,
  })
}

export function logout() {
  return authPost<void>('/api/auth/logout')
}