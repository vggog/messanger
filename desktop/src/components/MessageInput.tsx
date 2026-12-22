import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ru } from '../i18n-ru'
import { formatDuration } from '../lib/ui'
import { LockIcon, MicIcon, SendIcon, StopIcon } from './Icons'

interface MessageInputProps {
  disabled?: boolean
  canPost?: boolean
  onSend: (content: string) => Promise<void>
  onSendVoice: (blob: Blob, durationMs: number) => Promise<void>
}

export function MessageInput({ disabled, canPost = true, onSend, onSendVoice }: MessageInputProps) {
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [recordError, setRecordError] = useState<string | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startedAtRef = useRef<number>(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    return () => {
      mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop())
    }
  }, [])

  useEffect(() => {
    if (!recording) {
      setElapsed(0)
      return
    }
    const timer = window.setInterval(() => setElapsed(Date.now() - startedAtRef.current), 250)
    return () => window.clearInterval(timer)
  }, [recording])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const value = content.trim()
    if (!value || sending || !canPost) {
      return
    }
    setSending(true)
    try {
      await onSend(value)
      setContent('')
    } finally {
      setSending(false)
      inputRef.current?.focus()
    }
  }

  async function toggleRecording() {
    setRecordError(null)
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop()
      setRecording(false)
      return
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setRecordError(ru.micNotSupported)
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/ogg')
          ? 'audio/ogg'
          : ''
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream)
      chunksRef.current = []
      startedAtRef.current = Date.now()

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const durationMs = Date.now() - startedAtRef.current
        if (blob.size === 0) {
          setRecordError(ru.emptyRecording)
          return
        }
        setSending(true)
        try {
          await onSendVoice(blob, durationMs)
        } catch (err) {
          setRecordError(err instanceof Error ? err.message : ru.failedSendVoice)
        } finally {
          setSending(false)
        }
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setRecording(true)
    } catch {
      setRecordError(ru.micDenied)
    }
  }

  if (!canPost) {
    return (
      <div className="composer">
        <div className="composer-readonly">
          <LockIcon size={16} />
          {ru.channelOnlyAdmins}
        </div>
      </div>
    )
  }

  return (
    <form className="composer" onSubmit={onSubmit}>
      <div className="composer-inner">
        {recordError && <div className="banner error">{recordError}</div>}
        <div className="composer-row">
          <div className={recording ? 'composer-box recording' : 'composer-box'}>
            {recording ? (
              <div className="rec-indicator">
                <span className="rec-dot" />
                {ru.recording} {formatDuration(elapsed)}
              </div>
            ) : (
              <input
                ref={inputRef}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder={ru.typeMessage}
                disabled={disabled || sending}
                maxLength={4000}
                autoFocus
              />
            )}
          </div>
          {content.trim() && !recording ? (
            <button
              type="submit"
              className="send-btn"
              disabled={disabled || sending}
              title={ru.send}
              aria-label={ru.send}
            >
              <SendIcon size={22} />
            </button>
          ) : (
            <button
              type="button"
              className={recording ? 'send-btn recording' : 'send-btn'}
              onClick={() => void toggleRecording()}
              disabled={disabled || sending}
              title={recording ? ru.stop : ru.mic}
              aria-label={recording ? ru.stop : ru.mic}
            >
              {recording ? <StopIcon size={20} /> : <MicIcon size={22} />}
            </button>
          )}
        </div>
      </div>
    </form>
  )
}
