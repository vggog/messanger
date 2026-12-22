import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { listUsers } from '../api/auth'
import {
  createChannel,
  createDirectChat,
  createGroupChat,
  listChats,
  listMessages,
  sendMessage,
  sendVoiceMessage,
} from '../api/chats'
import { Avatar } from '../components/Avatar'
import { ChatList, ListSkeleton } from '../components/ChatList'
import {
  ChatIcon,
  ChevronLeftIcon,
  LogoMark,
  LogoutIcon,
  MegaphoneIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SunIcon,
  UsersIcon,
} from '../components/Icons'
import { MessageInput } from '../components/MessageInput'
import { MessageList } from '../components/MessageList'
import { NewChatModal } from '../components/NewChatModal'
import { UsersPanel } from '../components/UsersPanel'
import { useAuth } from '../context/AuthContext'
import { useChatSocket } from '../hooks/useChatSocket'
import { useTheme } from '../hooks/useTheme'
import { chatSubtitle, chatTitle } from '../lib/ui'
import { ru } from '../i18n/ru'
import type { Chat, MemberRef, Message, PublicUser } from '../types'

type SidebarTab = 'chats' | 'users'

/** Narrow screens (phone browsers) show either the list or the open chat, like the mobile app. */
const NARROW_QUERY = '(max-width: 860px)'

function isNarrow() {
  return window.matchMedia?.(NARROW_QUERY).matches ?? false
}

function typeLabel(type: Chat['type']) {
  if (type === 'CHANNEL') return ru.channel
  if (type === 'GROUP') return ru.group
  return ru.direct
}

export function MessengerPage() {
  const { user, logout } = useAuth()
  const [chats, setChats] = useState<Chat[]>([])
  const [users, setUsers] = useState<PublicUser[]>([])
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loadingChats, setLoadingChats] = useState(true)
  const [loadingUsers, setLoadingUsers] = useState(true)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('chats')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const { theme, toggleTheme } = useTheme()

  const selectedChat = useMemo(
    () => chats.find((chat) => chat.id === selectedChatId) ?? null,
    [chats, selectedChatId],
  )

  const canPost = useMemo(() => {
    if (!user || !selectedChat) {
      return false
    }
    if (selectedChat.type !== 'CHANNEL') {
      return true
    }
    const me = selectedChat.members.find((member) => member.userId === user.userId)
    return me?.role === 'OWNER' || me?.role === 'ADMIN'
  }, [selectedChat, user])

  const loadChats = useCallback(async () => {
    if (!user) {
      return
    }
    setLoadingChats(true)
    setError(null)
    try {
      const data = await listChats()
      setChats(data)
      setSelectedChatId((current) => current ?? (isNarrow() ? null : data[0]?.id ?? null))
      if (data.length === 0) {
        setSidebarTab('users')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.loadChatsFailed)
    } finally {
      setLoadingChats(false)
    }
  }, [user])

  const loadUsers = useCallback(async () => {
    if (!user) {
      return
    }
    setLoadingUsers(true)
    try {
      setUsers(await listUsers(user.userId))
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.loadUsersFailed)
    } finally {
      setLoadingUsers(false)
    }
  }, [user])

  useEffect(() => {
    void loadChats()
    void loadUsers()
  }, [loadChats, loadUsers])

  useEffect(() => {
    if (!user || !selectedChatId) {
      setMessages([])
      return
    }

    let cancelled = false
    setLoadingMessages(true)
    void listMessages(selectedChatId)
      .then((data) => {
        if (!cancelled) {
          setMessages([...data].reverse())
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : ru.loadMessagesFailed)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMessages(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [selectedChatId, user])

  useChatSocket({
    accessToken: user?.accessToken,
    chatId: selectedChatId,
    onMessage: (incoming) => {
      setMessages((current) => {
        if (current.some((message) => message.id === incoming.id)) {
          return current
        }
        return [...current, incoming]
      })
    },
  })

  if (!user) {
    return <Navigate to="/login" replace />
  }

  function appendMessage(message: Message) {
    setMessages((current) => {
      if (current.some((item) => item.id === message.id)) {
        return current
      }
      return [...current, message]
    })
  }

  async function handleSend(content: string) {
    if (!selectedChatId) {
      return
    }
    appendMessage(await sendMessage(selectedChatId, content))
  }

  async function handleSendVoice(blob: Blob, durationMs: number) {
    if (!selectedChatId) {
      return
    }
    appendMessage(await sendVoiceMessage(selectedChatId, blob, durationMs))
  }

  function switchTab(tab: SidebarTab) {
    setSidebarTab(tab)
    setFilter('')
  }

  function upsertChat(chat: Chat) {
    setChats((current) => [chat, ...current.filter((item) => item.id !== chat.id)])
    setSelectedChatId(chat.id)
    switchTab('chats')
  }

  async function handleCreateDirect(userId: string, username: string) {
    upsertChat(await createDirectChat(userId, username))
  }

  async function handleOpenUserChat(target: PublicUser) {
    if (!user) {
      return
    }
    const myId = user.userId
    setBusyUserId(target.id)
    setError(null)
    try {
      const existing = chats.find(
        (chat) =>
          chat.type === 'DIRECT' &&
          chat.members.some((member) => member.userId === target.id) &&
          chat.members.some((member) => member.userId === myId),
      )
      if (existing) {
        setSelectedChatId(existing.id)
        switchTab('chats')
        return
      }
      upsertChat(await createDirectChat(target.id, target.username))
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.openChatFailed)
    } finally {
      setBusyUserId(null)
    }
  }

  async function handleCreateGroup(title: string, members: MemberRef[]) {
    upsertChat(await createGroupChat(title, members))
  }

  async function handleCreateChannel(title: string, description: string, members: MemberRef[]) {
    upsertChat(await createChannel(title, description, members))
  }

  const headerTitle = selectedChat ? chatTitle(selectedChat, user.userId) : ru.selectChat
  const headerSubtitle = selectedChat ? chatSubtitle(selectedChat) : null

  return (
    <div className={selectedChat ? 'app-shell chat-open' : 'app-shell'}>
      <nav className="rail" aria-label={ru.appName}>
        <span className="logo">
          <LogoMark size={40} />
        </span>
        <button
          type="button"
          className={sidebarTab === 'chats' ? 'rail-btn active' : 'rail-btn'}
          onClick={() => switchTab('chats')}
          aria-label={ru.chats}
        >
          <ChatIcon size={22} />
          <span className="rail-label">{ru.chats}</span>
        </button>
        <button
          type="button"
          className={sidebarTab === 'users' ? 'rail-btn active' : 'rail-btn'}
          onClick={() => switchTab('users')}
          aria-label={ru.people}
        >
          <UsersIcon size={22} />
          <span className="rail-label">{ru.people}</span>
        </button>
        <button type="button" className="rail-btn" onClick={() => setModalOpen(true)} aria-label={ru.newChat}>
          <PlusIcon size={22} />
          <span className="rail-label">{ru.newGroupChannel}</span>
        </button>

        <span className="rail-spacer" />

        <button
          type="button"
          className="rail-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? ru.themeLight : ru.themeDark}
        >
          {theme === 'dark' ? <SunIcon size={21} /> : <MoonIcon size={21} />}
          <span className="rail-label">{theme === 'dark' ? ru.themeLight : ru.themeDark}</span>
        </button>
        <button type="button" className="rail-btn" onClick={logout} aria-label={ru.logout}>
          <LogoutIcon size={21} />
          <span className="rail-label">{ru.logout}</span>
        </button>
        <span className="rail-me" title={user.username}>
          <Avatar name={user.username} size="lg" />
          <span className="online-dot" />
        </span>
      </nav>

      <aside className="sidebar">
        <div className="sidebar-top">
          <span className="rail-me">
            <Avatar name={user.username} size="lg" />
            <span className="online-dot" />
          </span>
          <div className="sidebar-top-text">
            <strong>{ru.hello(user.username)}</strong>
            <span className="online">{ru.online}</span>
          </div>
          <button
            type="button"
            className="icon-btn filled round"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? ru.themeLight : ru.themeDark}
          >
            {theme === 'dark' ? <SunIcon size={19} /> : <MoonIcon size={19} />}
          </button>
          <button type="button" className="icon-btn filled round" onClick={logout} aria-label={ru.logout}>
            <LogoutIcon size={19} />
          </button>
        </div>

        <div className="sidebar-header">
          <h1>
            {sidebarTab === 'chats' ? ru.chats : ru.people}
            <span className="count">{sidebarTab === 'chats' ? chats.length : users.length}</span>
          </h1>
          <button
            type="button"
            className="icon-btn accent"
            onClick={() => setModalOpen(true)}
            title={ru.newGroupChannel}
            aria-label={ru.newGroupChannel}
          >
            <PlusIcon size={20} />
          </button>
        </div>

        <div className="sidebar-search">
          <div className="search-field">
            <SearchIcon size={16} />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={sidebarTab === 'chats' ? ru.filterChats : ru.filterUsers}
            />
          </div>
        </div>

        <div className="sidebar-tabs" role="tablist">
          {(['chats', 'users'] as SidebarTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={sidebarTab === tab}
              className={sidebarTab === tab ? 'active' : undefined}
              onClick={() => switchTab(tab)}
            >
              {tab === 'chats' ? <ChatIcon size={16} /> : <UsersIcon size={16} />}
              {tab === 'chats' ? ru.chats : ru.people}
              <span className="tab-count">{tab === 'chats' ? chats.length : users.length}</span>
            </button>
          ))}
        </div>

        {sidebarTab === 'users' ? (
          <UsersPanel
            users={users}
            loading={loadingUsers}
            busyUserId={busyUserId}
            filter={filter}
            onOpenChat={(target) => void handleOpenUserChat(target)}
          />
        ) : loadingChats ? (
          <ListSkeleton />
        ) : (
          <ChatList
            chats={chats}
            selectedChatId={selectedChatId}
            currentUserId={user.userId}
            filter={filter}
            onSelect={setSelectedChatId}
          />
        )}
      </aside>

      <main className="chat-panel">
        {selectedChat ? (
          <header className="chat-header">
            <button
              type="button"
              className="icon-btn back-btn"
              onClick={() => setSelectedChatId(null)}
              aria-label={ru.back}
            >
              <ChevronLeftIcon size={24} />
            </button>
            <Avatar name={headerTitle} type={selectedChat.type} size="lg" />
            <div className="chat-header-text">
              <h2>{headerTitle}</h2>
              {headerSubtitle && <div className="sub">{headerSubtitle}</div>}
            </div>
            <span className="pill">
              {selectedChat.type === 'CHANNEL' ? (
                <MegaphoneIcon size={14} />
              ) : selectedChat.type === 'GROUP' ? (
                <UsersIcon size={14} />
              ) : (
                <ChatIcon size={14} />
              )}
              {typeLabel(selectedChat.type)}
            </span>
          </header>
        ) : null}
        {error && <div className="banner error floating">{error}</div>}
        {selectedChat ? (
          <>
            {loadingMessages ? (
              <div className="welcome">
                <p className="muted">{ru.loadingMessages}</p>
              </div>
            ) : (
              <MessageList messages={messages} currentUserId={user.userId} chatType={selectedChat.type} />
            )}
            <MessageInput
              key={selectedChat.id}
              canPost={canPost}
              onSend={handleSend}
              onSendVoice={handleSendVoice}
            />
          </>
        ) : (
          <div className="welcome">
            <div className="welcome-inner">
              <div className="welcome-art">
                <ChatIcon size={46} />
              </div>
              <h2>{ru.welcomeTitle}</h2>
              <p className="muted">{ru.welcomeText}</p>
              <button type="button" className="btn welcome-action" onClick={() => setModalOpen(true)}>
                <PlusIcon size={18} />
                {ru.newChat}
              </button>
            </div>
          </div>
        )}
      </main>

      <NewChatModal
        open={modalOpen}
        currentUserId={user.userId}
        onClose={() => setModalOpen(false)}
        onCreateDirect={handleCreateDirect}
        onCreateGroup={handleCreateGroup}
        onCreateChannel={handleCreateChannel}
      />
    </div>
  )
}
