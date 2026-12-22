import type { PublicUser, TokenResponse } from '../types'
import { apiFetch, storeAuth } from './client'

export async function register(username: string, email: string, password: string) {
  const tokens = await apiFetch<TokenResponse>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, email, password }),
  })
  storeAuth(tokens)
  return tokens
}

export async function login(username: string, password: string) {
  const tokens = await apiFetch<TokenResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  storeAuth(tokens)
  return tokens
}

export function listUsers(excludeUserId?: string) {
  const query = excludeUserId ? `?excludeUserId=${encodeURIComponent(excludeUserId)}` : ''
  return apiFetch<PublicUser[]>(`/api/auth/users${query}`)
}

export function searchUsers(query: string) {
  return apiFetch<PublicUser[]>(`/api/auth/users/search?q=${encodeURIComponent(query)}`)
}

export function getUserById(userId: string) {
  return apiFetch<PublicUser>(`/api/auth/users/${userId}`)
}
