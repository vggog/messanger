import { Fragment, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { fetchMediaBlobUrl } from '../api/chats'
import { ru } from '../i18n/ru'
import { avatarBackground, dayKey, formatDay, formatDuration, formatTime } from '../lib/ui'
import type { ChatType, Message } from '../types'
import { Avatar } from './Avatar'
import { ChatIcon, PauseIcon, PlayIcon } from './Icons'

interface MessageListProps {
  messages: Message[]
  currentUserId: string
  chatType: ChatType
}

const GROUP_GAP_MS = 5 * 60 * 1000
const BARS = 36

function waveform(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0
  }
  return Array.from({ length: BARS }, (_, index) => {
    hash = (hash * 1103515245 + 12345) | 0
    const random = ((hash >>> 8) & 0xff) / 255
    const envelope = Math.sin((index / (BARS - 1)) * Math.PI) * 0.5 + 0.5
    return Math.max(0.18, Math.min(1, random * 0.7 * envelope + 0.25))
  })
}

function VoicePlayer({ id, mediaUrl, durationMs }: { id: string; mediaUrl: string; durationMs: number | null }) {
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [current, setCurrent] = useState(0)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const bars = useMemo(() => waveform(id), [id])

  useEffect(() => {
    let objectUrl: string | null = null
    let cancelled = false
    void fetchMediaBlobUrl(mediaUrl)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url)
          return
        }
        objectUrl = url
        setSrc(url)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [mediaUrl])

  function totalSeconds() {
    const audio = audioRef.current
    if (audio && Number.isFinite(audio.duration) && audio.duration > 0) return audio.duration
    return (durationMs ?? 0) / 1000
  }

  function toggle() {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) {
      void audio.play()
    } else {
      audio.pause()
    }
  }

  function seek(event: MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current
    const total = totalSeconds()
    if (!audio || !total) return
    const rect = event.currentTarget.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    audio.currentTime = ratio * total
  }

  if (error) {
    return <div className="voice-status">{ru.voiceUnavailable}</div>
  }

  const playedBars = Math.round(progress * BARS)
  const label = playing || current > 0 ? formatDuration(current * 1000) : formatDuration(durationMs)

  return (
    <div className="voice">
      <button
        type="button"
        className="voice-btn"
        onClick={toggle}
        disabled={!src}
        aria-label={playing ? ru.pause : ru.play}
      >
        {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
      </button>
      <div className="voice-body">
        <div className="voice-wave" onClick={seek}>
          {bars.map((height, index) => (
            <i key={index} className={index < playedBars ? 'played' : undefined} style={{ height: `${height * 100}%` }} />
          ))}
        </div>
        <span className="voice-time">{src ? label : ru.loadingVoice}</span>
      </div>
      {src && (
        <audio
          ref={audioRef}
          src={src}
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false)
            setProgress(0)
            setCurrent(0)
          }}
          onTimeUpdate={(event) => {
            const total = totalSeconds()
            const time = event.currentTarget.currentTime
            setCurrent(time)
            setProgress(total ? Math.min(1, time / total) : 0)
          }}
        />
      )}
    </div>
  )
}

export function MessageList({ messages, currentUserId, chatType }: MessageListProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="welcome">
        <div className="welcome-inner">
          <div className="welcome-art small">
            <ChatIcon size={30} />
          </div>
          <p className="muted">{ru.noMessages}</p>
        </div>
      </div>
    )
  }

  const showAuthors = chatType !== 'DIRECT'

  return (
    <div className="message-list">
      <div className="message-list-inner">
        {messages.map((message, index) => {
          const prev = messages[index - 1]
          const next = messages[index + 1]
          const mine = message.senderId === currentUserId
          const newDay = !prev || dayKey(prev.createdAt) !== dayKey(message.createdAt)
          const sameAsPrev =
            !newDay &&
            prev?.senderId === message.senderId &&
            new Date(message.createdAt).getTime() - new Date(prev.createdAt).getTime() < GROUP_GAP_MS
          const sameAsNext =
            !!next &&
            next.senderId === message.senderId &&
            dayKey(next.createdAt) === dayKey(message.createdAt) &&
            new Date(next.createdAt).getTime() - new Date(message.createdAt).getTime() < GROUP_GAP_MS
          const classes = ['msg-row']
          if (mine) classes.push('mine')
          if (!sameAsPrev) classes.push('group-start')
          if (!sameAsNext) classes.push('group-end')

          return (
            <Fragment key={message.id}>
              {newDay && <div className="day-divider">{formatDay(message.createdAt)}</div>}
              <div className={classes.join(' ')}>
                {!mine && showAuthors && (
                  <span className="avatar-slot">
                    {!sameAsNext && <Avatar name={message.senderUsername} size="sm" />}
                  </span>
                )}
                <div className="bubble">
                  {!mine && showAuthors && !sameAsPrev && (
                    <span
                      className="bubble-author"
                      style={{
                        background: avatarBackground(message.senderUsername),
                        WebkitBackgroundClip: 'text',
                        backgroundClip: 'text',
                        color: 'transparent',
                      }}
                    >
                      {message.senderUsername}
                    </span>
                  )}
                  {message.type === 'VOICE' && message.mediaUrl ? (
                    <>
                      <VoicePlayer id={message.id} mediaUrl={message.mediaUrl} durationMs={message.mediaDurationMs} />
                      <span className="bubble-meta">{formatTime(message.createdAt)}</span>
                    </>
                  ) : (
                    <>
                      {message.content}
                      <span className="bubble-meta">{formatTime(message.createdAt)}</span>
                    </>
                  )}
                </div>
              </div>
            </Fragment>
          )
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
