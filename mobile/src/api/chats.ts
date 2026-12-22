import { API_BASE } from '../config'
import type { Chat, Message } from '../types'
import { apiFetch, getStoredAuth } from './client'

export function listChats() {
  return apiFetch<Chat[]>('/api/chats')
}

export function createDirectChat(userId: string, username: string) {
  return apiFetch<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({ type: 'DIRECT', members: [{ userId, username }] }),
  })
}

export function listMessages(chatId: string) {
  return apiFetch<Message[]>(`/api/chats/${chatId}/messages?page=0&size=50`)
}

export function sendMessage(chatId: string, content: string) {
  return apiFetch<Message>(`/api/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export async function sendVoiceMessage(chatId: string, uri: string, durationMs: number, mimeType = 'audio/m4a') {
  const auth = await getStoredAuth()
  const form = new FormData()
  form.append('file', {
    uri,
    name: 'voice.m4a',
    type: mimeType,
  } as unknown as Blob)
  form.append('durationMs', String(Math.round(durationMs)))

  const response = await fetch(`${API_BASE}/api/chats/${chatId}/messages/voice`, {
    method: 'POST',
    headers: auth?.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : undefined,
    body: form,
  })
  if (!response.ok) {
    throw new Error(`Ошибка (${response.status})`)
  }
  return (await response.json()) as Message
}
