export interface TokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
  userId: string
  username: string
}

export interface RegisterStartedResponse {
  email: string
  message: string
  expiresInSeconds: number
}

export type ChatType = 'DIRECT' | 'GROUP' | 'CHANNEL'
export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER' | 'SUBSCRIBER'
export type MessageType = 'TEXT' | 'VOICE'

export interface ChatMember {
  userId: string
  username: string
  role: MemberRole
  joinedAt: string
}

export interface Chat {
  id: string
  title: string | null
  description: string | null
  type: ChatType
  createdAt: string
  members: ChatMember[]
}

export interface Message {
  id: string
  chatId: string
  senderId: string
  senderUsername: string
  type: MessageType
  content: string
  mediaUrl: string | null
  mediaMimeType: string | null
  mediaDurationMs: number | null
  createdAt: string
}

export interface AuthUser {
  userId: string
  username: string
  accessToken: string
  refreshToken: string
}

export interface MemberRef {
  userId: string
  username: string
}

export interface PublicUser {
  id: string
  username: string
}

export interface ApiError {
  timestamp?: string
  status?: number
  error?: string
  message?: string
}
