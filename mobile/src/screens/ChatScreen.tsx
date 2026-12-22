import { Ionicons } from '@expo/vector-icons'
import { Client } from '@stomp/stompjs'
import { Audio } from 'expo-av'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { listMessages, sendMessage, sendVoiceMessage } from '../api/chats'
import { Avatar, ErrorBanner, IconButton, RoundAction } from '../components/ui'
import { VoiceBubble } from '../components/VoiceBubble'
import { WS_BASE } from '../config'
import { useAuth } from '../context/AuthContext'
import { useStyles, useTheme } from '../context/ThemeContext'
import { cardShadow, radius, type Palette, type Scheme } from '../theme'
import type { Message } from '../types'
import { avatarColor, dayKey, formatDay, formatDuration, formatTime } from '../ui'
import type { OpenedChat } from './HomeScreen'

require('text-encoding')

const GROUP_GAP_MS = 5 * 60 * 1000

type Row =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'msg'; key: string; message: Message; first: boolean; last: boolean }

function buildRows(messages: Message[]): Row[] {
  const rows: Row[] = []
  messages.forEach((message, index) => {
    const prev = messages[index - 1]
    const next = messages[index + 1]
    const newDay = !prev || dayKey(prev.createdAt) !== dayKey(message.createdAt)
    const time = new Date(message.createdAt).getTime()
    const first =
      newDay || prev.senderId !== message.senderId || time - new Date(prev.createdAt).getTime() > GROUP_GAP_MS
    const last =
      !next ||
      next.senderId !== message.senderId ||
      dayKey(next.createdAt) !== dayKey(message.createdAt) ||
      new Date(next.createdAt).getTime() - time > GROUP_GAP_MS
    if (newDay) rows.push({ kind: 'day', key: `day-${message.id}`, label: formatDay(message.createdAt) })
    rows.push({ kind: 'msg', key: message.id, message, first, last })
  })
  return rows.reverse()
}

export function ChatScreen({ chat, onBack }: { chat: OpenedChat; onBack: () => void }) {
  const chatId = chat.id
  const { user } = useAuth()
  const insets = useSafeAreaInsets()
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  const [messages, setMessages] = useState<Message[]>([])
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const recordingRef = useRef<Audio.Recording | null>(null)
  const startedAt = useRef(0)
  const rows = useMemo(() => buildRows(messages), [messages])
  const showAuthors = chat.type !== 'DIRECT'

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void listMessages(chatId)
      .then((data) => {
        if (!cancelled) setMessages([...data].reverse())
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [chatId])

  useEffect(() => {
    if (!user?.accessToken) return
    const client = new Client({
      brokerURL: `${WS_BASE}/ws`,
      connectHeaders: { Authorization: `Bearer ${user.accessToken}` },
      forceBinaryWSFrames: true,
      appendMissingNULLonIncoming: true,
      reconnectDelay: 3000,
      onConnect: () => {
        client.subscribe(`/topic/chats.${chatId}`, (frame) => {
          const incoming = JSON.parse(frame.body) as Message
          setMessages((current) => (current.some((m) => m.id === incoming.id) ? current : [...current, incoming]))
        })
      },
    })
    client.activate()
    return () => {
      void client.deactivate()
    }
  }, [chatId, user?.accessToken])

  useEffect(() => {
    if (!recording) {
      setElapsed(0)
      return
    }
    const timer = setInterval(() => setElapsed(Date.now() - startedAt.current), 250)
    return () => clearInterval(timer)
  }, [recording])

  useEffect(() => {
    return () => {
      void recordingRef.current?.stopAndUnloadAsync().catch(() => undefined)
    }
  }, [])

  async function onSend() {
    const value = text.trim()
    if (!value || sending) return
    setSending(true)
    try {
      const message = await sendMessage(chatId, value)
      setMessages((current) => (current.some((m) => m.id === message.id) ? current : [...current, message]))
      setText('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка отправки')
    } finally {
      setSending(false)
    }
  }

  async function toggleRecord() {
    setError(null)
    if (recording && recordingRef.current) {
      setRecording(false)
      await recordingRef.current.stopAndUnloadAsync()
      const uri = recordingRef.current.getURI()
      const durationMs = Date.now() - startedAt.current
      recordingRef.current = null
      if (!uri) return
      setSending(true)
      try {
        const message = await sendVoiceMessage(chatId, uri, durationMs)
        setMessages((current) => (current.some((m) => m.id === message.id) ? current : [...current, message]))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка голосового')
      } finally {
        setSending(false)
      }
      return
    }

    const permission = await Audio.requestPermissionsAsync()
    if (!permission.granted) {
      setError('Нет доступа к микрофону')
      return
    }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true })
    const rec = new Audio.Recording()
    await rec.prepareToRecordAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY)
    await rec.startAsync()
    recordingRef.current = rec
    startedAt.current = Date.now()
    setRecording(true)
  }

  const hasText = text.trim().length > 0

  function renderRow({ item }: { item: Row }) {
    if (item.kind === 'day') {
      return (
        <View style={styles.dayWrap}>
          <Text style={styles.day}>{item.label}</Text>
        </View>
      )
    }
    const { message, first, last } = item
    const mine = message.senderId === user?.userId
    const voice = message.type === 'VOICE' && !!message.mediaUrl
    const content = (
      <>
        {!mine && showAuthors && first ? (
          <Text style={[styles.author, { color: avatarColor(message.senderUsername) }]}>{message.senderUsername}</Text>
        ) : null}
        {voice ? (
          <VoiceBubble id={message.id} mediaUrl={message.mediaUrl!} durationMs={message.mediaDurationMs} mine={mine} />
        ) : (
          <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{message.content}</Text>
        )}
        <Text style={[styles.time, mine && styles.timeMine]}>{formatTime(message.createdAt)}</Text>
      </>
    )
    return (
      <View style={[styles.msgRow, mine ? styles.rowMine : styles.rowTheirs, first && styles.groupStart]}>
        {!mine && showAuthors ? (
          <View style={styles.avatarSlot}>{last ? <Avatar name={message.senderUsername} size={30} /> : null}</View>
        ) : null}
        {mine ? (
          <LinearGradient
            colors={colors.bubbleMineGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bubble, { borderTopRightRadius: first ? 20 : 6, borderBottomRightRadius: last ? 4 : 6 }]}
          >
            {content}
          </LinearGradient>
        ) : (
          <View
            style={[
              styles.bubble,
              styles.theirs,
              { borderTopLeftRadius: first ? 20 : 6, borderBottomLeftRadius: last ? 4 : 6 },
            ]}
          >
            {content}
          </View>
        )}
      </View>
    )
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <IconButton icon="chevron-back" onPress={onBack} color={colors.text} size={26} accessibilityLabel="Назад" />
        <Avatar name={chat.title} size={40} type={chat.type} />
        <View style={styles.headerText}>
          <Text style={styles.title} numberOfLines={1}>
            {chat.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {chat.subtitle}
          </Text>
        </View>
      </View>

      {error ? (
        <View style={styles.errorWrap}>
          <ErrorBanner>{error}</ErrorBanner>
        </View>
      ) : null}

      {loading ? (
        <ActivityIndicator color={colors.accent} style={{ marginTop: 32, flex: 1 }} />
      ) : (
        <FlatList
          inverted
          style={styles.list}
          data={rows}
          keyExtractor={(item) => item.key}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIcon}>
                <Ionicons name="chatbubble-outline" size={30} color={colors.accent} />
              </View>
              <Text style={styles.empty}>Сообщений пока нет. Напишите первым!</Text>
            </View>
          }
          renderItem={renderRow}
        />
      )}

      {chat.canPost ? (
        <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          <View style={[styles.inputBox, recording && styles.inputBoxRec]}>
            {recording ? (
              <View style={styles.recRow}>
                <View style={styles.recDot} />
                <Text style={styles.recText}>Запись {formatDuration(elapsed)}</Text>
              </View>
            ) : (
              <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                placeholder="Сообщение"
                placeholderTextColor={colors.muted}
                selectionColor={colors.accent}
                editable={!sending}
                multiline
                maxLength={4000}
              />
            )}
          </View>
          {hasText && !recording ? (
            <RoundAction icon="send" onPress={() => void onSend()} disabled={sending} loading={sending} accessibilityLabel="Отправить" />
          ) : (
            <RoundAction
              icon={recording ? 'stop' : 'mic'}
              danger={recording}
              onPress={() => void toggleRecord()}
              disabled={sending}
              loading={sending}
              accessibilityLabel={recording ? 'Остановить запись' : 'Записать голосовое'}
            />
          )}
        </View>
      ) : (
        <View style={[styles.readonly, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Ionicons name="lock-closed-outline" size={16} color={colors.muted} />
          <Text style={styles.readonlyText}>Только админы канала могут писать</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  )
}

const makeStyles = (colors: Palette, scheme: Scheme) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.chatBg },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 8,
      paddingBottom: 10,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    headerText: { flex: 1, minWidth: 0 },
    title: { color: colors.text, fontSize: 17, fontWeight: '700' },
    subtitle: { color: colors.muted, fontSize: 13, marginTop: 1 },
    errorWrap: { paddingHorizontal: 12, paddingTop: 8 },
    list: { flex: 1 },
    listContent: { paddingHorizontal: 10, paddingVertical: 12, flexGrow: 1 },
    dayWrap: { alignItems: 'center', marginVertical: 12 },
    day: {
      color: colors.muted,
      fontSize: 12,
      fontWeight: '700',
      backgroundColor: colors.surface,
      borderRadius: radius.pill,
      paddingHorizontal: 12,
      paddingVertical: 4,
      overflow: 'hidden',
    },
    msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginTop: 2, maxWidth: '86%' },
    groupStart: { marginTop: 10 },
    rowMine: { alignSelf: 'flex-end' },
    rowTheirs: { alignSelf: 'flex-start' },
    avatarSlot: { width: 30 },
    bubble: { borderRadius: 20, paddingHorizontal: 12, paddingTop: 7, paddingBottom: 5, flexShrink: 1 },
    theirs: { backgroundColor: colors.bubbleTheirs, ...cardShadow(scheme) },
    author: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
    bubbleText: { color: colors.text, fontSize: 16, lineHeight: 22 },
    bubbleTextMine: { color: colors.white },
    time: { color: colors.muted, fontSize: 11, alignSelf: 'flex-end', marginTop: 2 },
    timeMine: { color: colors.bubbleMineMuted },
    emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, transform: [{ scaleY: -1 }] },
    emptyIcon: {
      width: 68,
      height: 68,
      borderRadius: 22,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '-6deg' }],
    },
    empty: { color: colors.muted, textAlign: 'center', lineHeight: 22, fontSize: 15 },
    composer: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 10,
      paddingTop: 8,
      alignItems: 'flex-end',
      backgroundColor: colors.chatBg,
    },
    inputBox: {
      flex: 1,
      minHeight: 48,
      maxHeight: 140,
      justifyContent: 'center',
      borderRadius: 24,
      paddingHorizontal: 16,
      backgroundColor: colors.surface2,
      borderWidth: 1,
      borderColor: colors.border,
    },
    inputBoxRec: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
    input: { color: colors.text, fontSize: 16, paddingTop: 12, paddingBottom: 12, maxHeight: 130 },
    recRow: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46 },
    recDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger },
    recText: { color: colors.danger, fontWeight: '700', fontSize: 15, fontVariant: ['tabular-nums'] },
    actionBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionRec: { backgroundColor: colors.danger },
    actionPressed: { transform: [{ scale: 0.94 }] },
    readonly: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingTop: 14,
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    readonlyText: { color: colors.muted, fontSize: 14 },
  })
