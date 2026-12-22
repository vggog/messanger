import { API_BASE, AUTH_BASE } from '../config'
import type { ApiError, TokenResponse } from '../types'

const ACCESS_KEY = 'messenger.accessToken'
const REFRESH_KEY = 'messenger.refreshToken'
const USER_ID_KEY = 'messenger.userId'
const USERNAME_KEY = 'messenger.username'

function resolveUrl(path: string) {
  if (path.startsWith('/api/auth')) {
    return `${AUTH_BASE}${path}`
  }
  if (path.startsWith('/api/')) {
    return `${API_BASE}${path}`
  }
  return path
}

export function getStoredAuth() {
  const accessToken = localStorage.getItem(ACCESS_KEY)
  const refreshToken = localStorage.getItem(REFRESH_KEY)
  const userId = localStorage.getItem(USER_ID_KEY)
  const username = localStorage.getItem(USERNAME_KEY)
  if (!accessToken || !refreshToken || !userId || !username) {
    return null
  }
  return { accessToken, refreshToken, userId, username }
}

export function storeAuth(tokens: TokenResponse) {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
  localStorage.setItem(USER_ID_KEY, tokens.userId)
  localStorage.setItem(USERNAME_KEY, tokens.username)
}

export function clearAuth() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_ID_KEY)
  localStorage.removeItem(USERNAME_KEY)
}

let refreshPromise: Promise<TokenResponse | null> | null = null

async function refreshAccessToken(): Promise<TokenResponse | null> {
  const refreshToken = localStorage.getItem(REFRESH_KEY)
  if (!refreshToken) {
    return null
  }
  const response = await fetch(resolveUrl('/api/auth/refresh'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  })
  if (!response.ok) {
    clearAuth()
    return null
  }
  const tokens = (await response.json()) as TokenResponse
  storeAuth(tokens)
  return tokens
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const accessToken = localStorage.getItem(ACCESS_KEY)
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  const response = await fetch(resolveUrl(path), { ...init, headers })

  if (response.status === 401 && retry && !path.startsWith('/api/auth/')) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null
      })
    }
    const tokens = await refreshPromise
    if (tokens) {
      return apiFetch<T>(path, init, false)
    }
  }

  if (!response.ok) {
    let message = `Ошибка запроса (${response.status})`
    try {
      const error = (await response.json()) as ApiError
      if (error.message) {
        message = error.message
      }
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}
