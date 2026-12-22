import type { Chat } from '../types'
import { ru } from '../i18n-ru'

const AVATAR_GRADIENTS = [
  ['#ff9a5a', '#ff5e62'],
  ['#5ee7b0', '#1fa67a'],
  ['#7aa2ff', '#5562ea'],
  ['#ffcf5a', '#f59e0b'],
  ['#c084fc', '#8b5cf6'],
  ['#5ad1ff', '#0ea5e9'],
  ['#ff8fc4', '#e2477f'],
]

export function avatarBackground(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  const [from, to] = AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length]
  return `linear-gradient(140deg, ${from}, ${to})`
}

export function initials(name: string) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function chatTitle(chat: Chat, currentUserId: string) {
  if (chat.type !== 'DIRECT' && chat.title) {
    return chat.title
  }
  return chat.members.find((member) => member.userId !== currentUserId)?.username ?? ru.chat
}

export function chatSubtitle(chat: Chat) {
  if (chat.type === 'CHANNEL') return chat.description || ru.subscribersCount(chat.members.length)
  if (chat.type === 'GROUP') return ru.membersCount(chat.members.length)
  return ru.directMessage
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

export function dayKey(value: string) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function formatDay(value: string) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (dayKey(value) === dayKey(today.toISOString())) return ru.today
  if (dayKey(value) === dayKey(yesterday.toISOString())) return ru.yesterday
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

export function formatDuration(ms: number | null | undefined) {
  if (!ms || ms <= 0 || !Number.isFinite(ms)) {
    return '0:00'
  }
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
