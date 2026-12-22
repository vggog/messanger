import { ru } from '../i18n-ru'
import type { PublicUser } from '../types'
import { Avatar } from './Avatar'
import { ListSkeleton } from './ChatList'
import { ChatIcon } from './Icons'

interface UsersPanelProps {
  users: PublicUser[]
  loading: boolean
  busyUserId: string | null
  filter: string
  onOpenChat: (user: PublicUser) => void
}

export function UsersPanel({ users, loading, busyUserId, filter, onOpenChat }: UsersPanelProps) {
  if (loading) {
    return <ListSkeleton />
  }

  if (users.length === 0) {
    return <div className="empty">{ru.noUsers}</div>
  }

  const query = filter.trim().toLowerCase()
  const visible = query ? users.filter((user) => user.username.toLowerCase().includes(query)) : users

  if (visible.length === 0) {
    return <div className="empty">{ru.nothingFound}</div>
  }

  return (
    <ul className="list">
      {visible.map((user) => (
        <li key={user.id}>
          <button
            type="button"
            className="list-item"
            disabled={busyUserId === user.id}
            onClick={() => onOpenChat(user)}
          >
            <Avatar name={user.username} />
            <span className="list-item-text">
              <span className="list-item-title">{user.username}</span>
              <span className="list-item-sub">{busyUserId === user.id ? ru.opening : ru.tapToChat}</span>
            </span>
            <span className="list-item-action">
              <ChatIcon size={18} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
