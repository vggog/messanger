import { useEffect, useState } from 'react'
import { searchUsers } from '../api/auth'
import { ru } from '../i18n/ru'
import type { PublicUser } from '../types'
import { Avatar } from './Avatar'
import { SearchIcon } from './Icons'

interface UserSearchProps {
  excludeUserId?: string
  excludeIds?: string[]
  onSelect: (user: PublicUser) => void
  placeholder?: string
}

export function UserSearch({ excludeUserId, excludeIds = [], onSelect, placeholder = ru.searchPlaceholder }: UserSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const value = query.trim()
    if (value.length < 2) {
      setResults([])
      setError(null)
      return
    }

    const timer = window.setTimeout(() => {
      setLoading(true)
      setError(null)
      void searchUsers(value)
        .then((users) => {
          setResults(users.filter((user) => user.id !== excludeUserId))
        })
        .catch((err: unknown) => {
          setResults([])
          setError(err instanceof Error ? err.message : 'Ошибка поиска')
        })
        .finally(() => setLoading(false))
    }, 300)

    return () => window.clearTimeout(timer)
  }, [query, excludeUserId])

  const visible = results.filter((user) => !excludeIds.includes(user.id))

  return (
    <div className="user-search">
      <label className="field">
        {ru.findUser}
        <span className="search-field">
          <SearchIcon size={16} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} />
        </span>
      </label>
      {loading && <div className="hint">{ru.searching}</div>}
      {error && <div className="banner error">{error}</div>}
      {!loading && query.trim().length >= 2 && visible.length === 0 && !error && (
        <div className="hint">{ru.noUsersFound}</div>
      )}
      {visible.length > 0 && (
        <ul className="search-results">
          {visible.map((user) => (
            <li key={user.id}>
              <button type="button" className="list-item" onClick={() => onSelect(user)}>
                <Avatar name={user.username} size="sm" />
                <span className="list-item-text">
                  <span className="list-item-title">{user.username}</span>
                  <span className="list-item-sub">{user.id}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
