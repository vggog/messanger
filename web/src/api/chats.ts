import type { Chat, MemberRef, Message } from '../types'
import { apiFetch, getStoredAuth } from './client'

export function listChats() {
  return apiFetch<Chat[]>('/api/chats')
}

export function createDirectChat(userId: string, username: string) {
  return apiFetch<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({
      type: 'DIRECT',
      members: [{ userId, username }],
    }),
  })
}

export function createGroupChat(title: string, members: MemberRef[]) {
  return apiFetch<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({
      type: 'GROUP',
      title,
      members,
    }),
  })
}

export function createChannel(title: string, description: string, members: MemberRef[] = []) {
  return apiFetch<Chat>('/api/chats', {
    method: 'POST',
    body: JSON.stringify({
      type: 'CHANNEL',
      title,
      description: description || null,
      members,
    }),
  })
}

export function addMembers(chatId: string, members: MemberRef[]) {
  return apiFetch<Chat>(`/api/chats/${chatId}/members`, {
    method: 'POST',
    body: JSON.stringify({ members }),
  })
}

export function listMessages(chatId: string, page = 0, size = 50) {
  return apiFetch<Message[]>(`/api/chats/${chatId}/messages?page=${page}&size=${size}`)
}

export function sendMessage(chatId: string, content: string) {
  return apiFetch<Message>(`/api/chats/${chatId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  })
}

export async function sendVoiceMessage(chatId: string, blob: Blob, durationMs: number) {
  const formData = new FormData()
  const extension = blob.type.includes('ogg') ? 'ogg' : 'webm'
  formData.append('file', blob, `voice.${extension}`)
  formData.append('durationMs', String(Math.round(durationMs)))

  const auth = getStoredAuth()
  const headers = new Headers()
  if (auth?.accessToken) {
    headers.set('Authorization', `Bearer ${auth.accessToken}`)
  }

  const response = await fetch(`/api/chats/${chatId}/messages/voice`, {
    method: 'POST',
    headers,
    body: formData,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const error = (await response.json()) as { message?: string }
      if (error.message) {
        message = error.message
      }
    } catch {
      // ignore
    }
    throw new Error(message)
  }

  return (await response.json()) as Message
}

export async function fetchMediaBlobUrl(mediaUrl: string) {
  const auth = getStoredAuth()
  const headers = new Headers()
  if (auth?.accessToken) {
    headers.set('Authorization', `Bearer ${auth.accessToken}`)
  }
  const response = await fetch(mediaUrl, { headers })
  if (!response.ok) {
    throw new Error('Failed to load media')
  }
  const blob = await response.blob()
  return URL.createObjectURL(blob)
}
