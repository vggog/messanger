import { useEffect, useState, type FormEvent } from 'react'
import { ru } from '../i18n/ru'
import type { ChatType, MemberRef, PublicUser } from '../types'
import { Avatar } from './Avatar'
import { ChatIcon, CloseIcon, MegaphoneIcon, UsersIcon } from './Icons'
import { UserSearch } from './UserSearch'

interface NewChatModalProps {
  open: boolean
  currentUserId: string
  onClose: () => void
  onCreateDirect: (userId: string, username: string) => Promise<void>
  onCreateGroup: (title: string, members: MemberRef[]) => Promise<void>
  onCreateChannel: (title: string, description: string, members: MemberRef[]) => Promise<void>
}

const TYPES: { type: ChatType; label: string; icon: typeof ChatIcon }[] = [
  { type: 'DIRECT', label: ru.direct, icon: ChatIcon },
  { type: 'GROUP', label: ru.group, icon: UsersIcon },
  { type: 'CHANNEL', label: ru.channel, icon: MegaphoneIcon },
]

export function NewChatModal({
  open,
  currentUserId,
  onClose,
  onCreateDirect,
  onCreateGroup,
  onCreateChannel,
}: NewChatModalProps) {
  const [type, setType] = useState<ChatType>('DIRECT')
  const [directUser, setDirectUser] = useState<PublicUser | null>(null)
  const [members, setMembers] = useState<PublicUser[]>([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) {
    return null
  }

  function resetForm() {
    setDirectUser(null)
    setMembers([])
    setTitle('')
    setDescription('')
    setError(null)
  }

  function addMember(user: PublicUser) {
    setMembers((current) => {
      if (current.some((item) => item.id === user.id) || user.id === currentUserId) {
        return current
      }
      return [...current, user]
    })
  }

  function removeMember(userId: string) {
    setMembers((current) => current.filter((item) => item.id !== userId))
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (type === 'DIRECT') {
        if (!directUser) {
          throw new Error(ru.selectUserError)
        }
        await onCreateDirect(directUser.id, directUser.username)
      } else {
        const memberRefs = members.map((user) => ({ userId: user.id, username: user.username }))
        if (type === 'GROUP') {
          if (memberRefs.length < 1) {
            throw new Error(ru.addMemberError)
          }
          await onCreateGroup(title.trim(), memberRefs)
        } else {
          await onCreateChannel(title.trim(), description.trim(), memberRefs)
        }
      }
      resetForm()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.createChatFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={ru.newConversation}
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={onSubmit}
      >
        <div className="modal-head">
          <h2>{ru.newConversation}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={ru.close}>
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="segmented" role="tablist">
          {TYPES.map(({ type: item, label, icon: Icon }) => (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={type === item}
              className={type === item ? 'active' : undefined}
              onClick={() => {
                setType(item)
                setError(null)
              }}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {error && <div className="banner error">{error}</div>}

        {type === 'DIRECT' ? (
          <>
            {directUser && (
              <div className="selected-card">
                <Avatar name={directUser.username} size="sm" />
                <span className="list-item-text">
                  <span className="list-item-title">{directUser.username}</span>
                  <span className="list-item-sub">{directUser.id}</span>
                </span>
                <button type="button" className="icon-btn" onClick={() => setDirectUser(null)} aria-label={ru.remove}>
                  <CloseIcon size={16} />
                </button>
              </div>
            )}
            <UserSearch excludeUserId={currentUserId} onSelect={setDirectUser} />
          </>
        ) : (
          <>
            <label className="field">
              {ru.title}
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'CHANNEL' ? 'Например, «Новости команды»' : 'Например, «Проект X»'}
                required
              />
            </label>
            {type === 'CHANNEL' && (
              <label className="field">
                {ru.description}
                <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="О чём канал" />
              </label>
            )}
            {members.length > 0 && (
              <ul className="chips">
                {members.map((user) => (
                  <li key={user.id} className="chip">
                    <Avatar name={user.username} size="sm" />
                    {user.username}
                    <button type="button" onClick={() => removeMember(user.id)} aria-label={ru.remove}>
                      <CloseIcon size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <UserSearch
              excludeUserId={currentUserId}
              excludeIds={members.map((member) => member.id)}
              onSelect={addMember}
            />
            <p className="hint">{type === 'CHANNEL' ? ru.channelHint : ru.groupHint}</p>
          </>
        )}

        <div className="modal-actions">
          <button type="button" className="btn ghost" onClick={onClose}>
            {ru.cancel}
          </button>
          <button type="submit" className="btn" disabled={loading}>
            {loading ? ru.creating : ru.create}
          </button>
        </div>
      </form>
    </div>
  )
}
