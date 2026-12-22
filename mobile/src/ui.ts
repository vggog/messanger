import type { Chat } from './types'

// Same gradients as web/desktop (lib/ui.ts → AVATAR_GRADIENTS).
const AVATAR_GRADIENTS: [string, string][] = [
  ['#ff9a5a', '#ff5e62'],
  ['#5ee7b0', '#1fa67a'],
  ['#7aa2ff', '#5562ea'],
  ['#ffcf5a', '#f59e0b'],
  ['#c084fc', '#8b5cf6'],
  ['#5ad1ff', '#0ea5e9'],
  ['#ff8fc4', '#e2477f'],
]

export function avatarGradient(seed: string): [string, string] {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length]
}

/** Solid colour of an avatar, used for author names in group chats. */
export function avatarColor(seed: string) {
  return avatarGradient(seed)[1]
}

export function initials(name: string) {
  const parts = name.trim().split(/[\s._-]+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

function plural(n: number, one: string, few: string, many: string) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export function chatTitle(chat: Chat, currentUserId?: string) {
  if (chat.type !== 'DIRECT' && chat.title) return chat.title
  return chat.members.find((m) => m.userId !== currentUserId)?.username ?? 'Чат'
}

export function chatSubtitle(chat: Chat) {
  const n = chat.members.length
  if (chat.type === 'CHANNEL') {
    return chat.description || `${n} ${plural(n, 'подписчик', 'подписчика', 'подписчиков')}`
  }
  if (chat.type === 'GROUP') return `${n} ${plural(n, 'участник', 'участника', 'участников')}`
  return 'Личные сообщения'
}

export function formatTime(value: string) {
  const date = new Date(value)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function dayKey(value: string | Date) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']

export function formatDay(value: string) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (dayKey(date) === dayKey(today)) return 'Сегодня'
  if (dayKey(date) === dayKey(yesterday)) return 'Вчера'
  const base = `${date.getDate()} ${MONTHS[date.getMonth()]}`
  return date.getFullYear() === today.getFullYear() ? base : `${base} ${date.getFullYear()}`
}

export function formatDuration(ms: number | null | undefined) {
  if (!ms || ms <= 0 || !Number.isFinite(ms)) return '0:00'
  const total = Math.round(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}
