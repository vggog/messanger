import { ru } from '../i18n/ru'
import { chatSubtitle, chatTitle } from '../lib/ui'
import type { Chat } from '../types'
import { Avatar } from './Avatar'

interface ChatListProps {
  chats: Chat[]
  selectedChatId: string | null
  currentUserId: string
  filter: string
  onSelect: (chatId: string) => void
}

export function ChatList({ chats, selectedChatId, currentUserId, filter, onSelect }: ChatListProps) {
  const query = filter.trim().toLowerCase()
  const visible = query
    ? chats.filter((chat) => chatTitle(chat, currentUserId).toLowerCase().includes(query))
    : chats

  if (chats.length === 0) {
    return <div className="empty">{ru.noChats}</div>
  }
  if (visible.length === 0) {
    return <div className="empty">{ru.nothingFound}</div>
  }

  return (
    <ul className="list">
      {visible.map((chat) => {
        const title = chatTitle(chat, currentUserId)
        return (
          <li key={chat.id}>
            <button
              type="button"
              className={chat.id === selectedChatId ? 'list-item active' : 'list-item'}
              onClick={() => onSelect(chat.id)}
            >
              <Avatar name={title} type={chat.type} />
              <span className="list-item-text">
                <span className="list-item-title">{title}</span>
                <span className="list-item-sub">{chatSubtitle(chat)}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function ListSkeleton() {
  return (
    <div className="list" aria-busy>
      {Array.from({ length: 6 }, (_, index) => (
        <div className="skeleton-row" key={index}>
          <span className="sk-avatar" />
          <span className="sk-lines">
            <span className="sk-line" />
            <span className="sk-line" />
          </span>
        </div>
      ))}
    </div>
  )
}
