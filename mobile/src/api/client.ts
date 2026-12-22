import AsyncStorage from '@react-native-async-storage/async-storage'
import { API_BASE, AUTH_BASE } from '../config'
import type { ApiError, TokenResponse } from '../types'

const ACCESS_KEY = 'messenger.accessToken'
const REFRESH_KEY = 'messenger.refreshToken'
const USER_ID_KEY = 'messenger.userId'
const USERNAME_KEY = 'messenger.username'

function resolveUrl(path: string) {
  if (path.startsWith('/api/auth')) return `${AUTH_BASE}${path}`
  if (path.startsWith('/api/')) return `${API_BASE}${path}`
  return path
}

export async function getStoredAuth() {
  const [accessToken, refreshToken, userId, username] = await Promise.all([
    AsyncStorage.getItem(ACCESS_KEY),
    AsyncStorage.getItem(REFRESH_KEY),
    AsyncStorage.getItem(USER_ID_KEY),
    AsyncStorage.getItem(USERNAME_KEY),
  ])
  if (!accessToken || !refreshToken || !userId || !username) return null
  return { accessToken, refreshToken, userId, username }
}

export async function storeAuth(tokens: TokenResponse) {
  await AsyncStorage.multiSet([
    [ACCESS_KEY, tokens.accessToken],
    [REFRESH_KEY, tokens.refreshToken],
    [USER_ID_KEY, tokens.userId],
    [USERNAME_KEY, tokens.username],
  ])
}

export async function clearAuth() {
  await AsyncStorage.multiRemove([ACCESS_KEY, REFRESH_KEY, USER_ID_KEY, USERNAME_KEY])
}

export async function apiFetch<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const accessToken = await AsyncStorage.getItem(ACCESS_KEY)
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)

  const response = await fetch(resolveUrl(path), { ...init, headers })

  if (response.status === 401 && retry && !path.startsWith('/api/auth/')) {
    const refreshToken = await AsyncStorage.getItem(REFRESH_KEY)
    if (refreshToken) {
      const refreshRes = await fetch(resolveUrl('/api/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (refreshRes.ok) {
        const tokens = (await refreshRes.json()) as TokenResponse
        await storeAuth(tokens)
        return apiFetch<T>(path, init, false)
      }
      await clearAuth()
    }
  }

  if (!response.ok) {
    let message = `Ошибка (${response.status})`
    try {
      const error = (await response.json()) as ApiError
      if (error.message) message = error.message
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}
