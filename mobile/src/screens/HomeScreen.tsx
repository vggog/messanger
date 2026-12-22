import { Ionicons } from '@expo/vector-icons'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { listUsers } from '../api/auth'
import { createDirectChat, listChats } from '../api/chats'
import { Avatar, ErrorBanner, IconButton } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { ru } from '../i18n'
import { useStyles, useTheme } from '../context/ThemeContext'
import { radius, type Palette } from '../theme'
import type { Chat, ChatType, PublicUser } from '../types'
import { chatSubtitle, chatTitle } from '../ui'

export interface OpenedChat {
  id: string
  title: string
  subtitle: string
  type: ChatType
  canPost: boolean
}

type Tab = 'chats' | 'users'

function EmptyState({ icon, text, action }: { icon: 'chatbubbles-outline' | 'people-outline' | 'search'; text: string; action?: { label: string; onPress: () => void } }) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={34} color={colors.accent} />
      </View>
      <Text style={styles.empty}>{text}</Text>
      {action ? (
        <Pressable onPress={action.onPress} style={styles.emptyAction}>
          <Text style={styles.emptyActionText}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}

export function HomeScreen({ onOpenChat }: { onOpenChat: (chat: OpenedChat) => void }) {
  const { user, logout } = useAuth()
  const insets = useSafeAreaInsets()
  const styles = useStyles(makeStyles)
  const { colors, scheme, toggleTheme } = useTheme()
  const [tab, setTab] = useState<Tab>('chats')
  const [users, setUsers] = useState<PublicUser[]>([])
  const [chats, setChats] = useState<Chat[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const reload = useCallback(
    async (silent = false) => {
      if (!user) return
      if (!silent) setLoading(true)
      setError(null)
      try {
        const [u, c] = await Promise.all([listUsers(user.userId), listChats()])
        setUsers(u)
        setChats(c)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [user],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  function toOpened(chat: Chat): OpenedChat {
    const me = chat.members.find((m) => m.userId === user?.userId)
    return {
      id: chat.id,
      title: chatTitle(chat, user?.userId),
      subtitle: chatSubtitle(chat),
      type: chat.type,
      canPost: chat.type !== 'CHANNEL' || me?.role === 'OWNER' || me?.role === 'ADMIN',
    }
  }

  async function openUser(target: PublicUser) {
    if (!user) return
    setBusyId(target.id)
    try {
      const existing = chats.find(
        (chat) =>
          chat.type === 'DIRECT' &&
          chat.members.some((m) => m.userId === target.id) &&
          chat.members.some((m) => m.userId === user.userId),
      )
      if (existing) {
        onOpenChat(toOpened(existing))
        return
      }
      const chat = await createDirectChat(target.id, target.username)
      setChats((prev) => [chat, ...prev.filter((c) => c.id !== chat.id)])
      onOpenChat(toOpened(chat))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось открыть чат')
    } finally {
      setBusyId(null)
    }
  }

  const q = query.trim().toLowerCase()
  const visibleChats = useMemo(
    () => (q ? chats.filter((c) => chatTitle(c, user?.userId).toLowerCase().includes(q)) : chats),
    [chats, q, user?.userId],
  )
  const visibleUsers = useMemo(
    () => (q ? users.filter((u) => u.username.toLowerCase().includes(q)) : users),
    [users, q],
  )

  const refreshControl = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true)
        void reload(true)
      }}
      tintColor={colors.accent}
      colors={[colors.accent]}
      progressBackgroundColor={colors.surface2}
    />
  )

  const listProps = {
    refreshControl,
    keyboardShouldPersistTaps: 'handled' as const,
    contentContainerStyle: { paddingBottom: insets.bottom + 24, paddingHorizontal: 8 },
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.me}>
          <View>
            <Avatar name={user?.username ?? 'U'} size={42} />
            <View style={styles.onlineDot} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.hello} numberOfLines={1}>
              Привет, {user?.username}
            </Text>
            <Text style={styles.online}>в сети</Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <IconButton
            icon={scheme === 'dark' ? 'sunny-outline' : 'moon-outline'}
            onPress={toggleTheme}
            style={styles.headerBtn}
            accessibilityLabel={scheme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
          />
          <IconButton icon="log-out-outline" onPress={() => void logout()} style={styles.headerBtn} accessibilityLabel={ru.logout} />
        </View>
      </View>

      <Text style={styles.bigTitle}>{tab === 'chats' ? ru.chats : 'Люди'}</Text>

      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={tab === 'chats' ? 'Поиск по чатам' : 'Поиск людей'}
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          autoCapitalize="none"
          autoCorrect={false}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.tabs}>
        {(['chats', 'users'] as Tab[]).map((item) => {
          const active = tab === item
          const count = item === 'chats' ? chats.length : users.length
          return (
            <Pressable key={item} style={[styles.tab, active && styles.tabActive]} onPress={() => setTab(item)}>
              <Ionicons
                name={item === 'chats' ? (active ? 'chatbubbles' : 'chatbubbles-outline') : active ? 'people' : 'people-outline'}
                size={16}
                color={active ? colors.text : colors.muted}
              />
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {item === 'chats' ? ru.chats : 'Люди'}
              </Text>
              {count > 0 ? (
                <View style={[styles.badge, active && styles.badgeActive]}>
                  <Text style={[styles.badgeText, active && styles.badgeTextActive]}>{count}</Text>
                </View>
              ) : null}
            </Pressable>
          )
        })}
      </View>

      {error ? (
        <View style={styles.errorWrap}>
          <ErrorBanner>{error}</ErrorBanner>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 48 }} />
      ) : tab === 'users' ? (
        <FlatList
          {...listProps}
          data={visibleUsers}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            <EmptyState icon={q ? 'search' : 'people-outline'} text={q ? 'Никого не нашли' : ru.emptyUsers} />
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              onPress={() => void openUser(item)}
              disabled={busyId === item.id}
            >
              <Avatar name={item.username} size={52} />
              <View style={styles.rowBody}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.username}
                </Text>
                <Text style={styles.rowSub}>{busyId === item.id ? 'Открытие…' : 'Нажмите, чтобы написать'}</Text>
              </View>
              {busyId === item.id ? (
                <ActivityIndicator color={colors.accent} />
              ) : (
                <View style={styles.rowAction}>
                  <Ionicons name="chatbubble-ellipses" size={18} color={colors.accent} />
                </View>
              )}
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          {...listProps}
          data={visibleChats}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={
            q ? (
              <EmptyState icon="search" text="Ничего не найдено" />
            ) : (
              <EmptyState
                icon="chatbubbles-outline"
                text="Чатов пока нет"
                action={{ label: 'Найти собеседника', onPress: () => setTab('users') }}
              />
            )
          }
          renderItem={({ item }) => {
            const title = chatTitle(item, user?.userId)
            return (
              <Pressable
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                onPress={() => onOpenChat(toOpened(item))}
              >
                <Avatar name={title} size={52} type={item.type} />
                <View style={styles.rowBody}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {title}
                  </Text>
                  <Text style={styles.rowSub} numberOfLines={1}>
                    {chatSubtitle(item)}
                  </Text>
                </View>
              </Pressable>
            )
          }}
        />
      )}
    </View>
  )
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.bg },
    header: {
      paddingHorizontal: 16,
      paddingTop: 10,
      flexDirection: 'row',
      alignItems: 'center',
    },
    me: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 12 },
    onlineDot: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: colors.success,
      borderWidth: 2,
      borderColor: colors.bg,
    },
    hello: { color: colors.text, fontSize: 16, fontWeight: '700' },
    online: { color: colors.success, fontSize: 13, marginTop: 1 },
    headerBtn: { backgroundColor: colors.surface2 },
    headerActions: { flexDirection: 'row', gap: 8 },
    bigTitle: {
      color: colors.text,
      fontSize: 34,
      fontWeight: '800',
      letterSpacing: -0.8,
      paddingHorizontal: 16,
      marginTop: 18,
      marginBottom: 12,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginHorizontal: 16,
      paddingHorizontal: 14,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.surface2,
    },
    searchInput: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 0 },
    tabs: {
      flexDirection: 'row',
      marginHorizontal: 16,
      marginTop: 12,
      marginBottom: 6,
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 4,
      gap: 4,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      gap: 6,
      borderRadius: 10,
      paddingVertical: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    tabActive: { backgroundColor: colors.surface3 },
    tabText: { color: colors.muted, fontWeight: '700', fontSize: 14 },
    tabTextActive: { color: colors.text },
    badge: {
      minWidth: 20,
      height: 20,
      paddingHorizontal: 6,
      borderRadius: 10,
      backgroundColor: colors.surface2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    badgeActive: { backgroundColor: colors.accent },
    badgeText: { color: colors.muted, fontSize: 11, fontWeight: '800' },
    badgeTextActive: { color: colors.white },
    errorWrap: { marginHorizontal: 16, marginTop: 8 },
    row: {
      flexDirection: 'row',
      gap: 14,
      paddingHorizontal: 10,
      paddingVertical: 10,
      alignItems: 'center',
      borderRadius: radius.lg,
    },
    rowPressed: { backgroundColor: colors.surface },
    rowBody: { flex: 1, minWidth: 0 },
    rowTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
    rowSub: { color: colors.muted, fontSize: 14, marginTop: 2 },
    rowAction: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyWrap: { alignItems: 'center', marginTop: 56, paddingHorizontal: 32, gap: 12 },
    emptyIcon: {
      width: 76,
      height: 76,
      borderRadius: 24,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-6deg' }],
    },
    empty: { color: colors.muted, textAlign: 'center', fontSize: 15, lineHeight: 21 },
    emptyAction: {
      marginTop: 4,
      paddingHorizontal: 18,
      paddingVertical: 10,
      borderRadius: radius.pill,
      backgroundColor: colors.accentSoft,
    },
    emptyActionText: { color: colors.accent, fontWeight: '700' },
  })
