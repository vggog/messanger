import type { ChatType } from '../types'
import { avatarBackground, initials } from '../lib/ui'
import { MegaphoneIcon, UsersIcon } from './Icons'

interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
  type?: ChatType
}

export function Avatar({ name, size = 'md', type = 'DIRECT' }: AvatarProps) {
  return (
    <span className={`avatar avatar-${size}`} style={{ background: avatarBackground(name) }}>
      {initials(name)}
      {type !== 'DIRECT' && (
        <span className="avatar-badge" title={type === 'CHANNEL' ? 'Канал' : 'Группа'}>
          {type === 'CHANNEL' ? <MegaphoneIcon size={10} /> : <UsersIcon size={10} />}
        </span>
      )}
    </span>
  )
}
