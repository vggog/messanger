import { Ionicons } from '@expo/vector-icons'
import { Audio, type AVPlaybackStatus } from 'expo-av'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { getStoredAuth } from '../api/client'
import { API_BASE } from '../config'
import { useTheme } from '../context/ThemeContext'
import { formatDuration } from '../ui'

const BARS = 28

function waveform(seed: string) {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) | 0
  return Array.from({ length: BARS }, (_, index) => {
    hash = (hash * 1103515245 + 12345) | 0
    const random = ((hash >>> 8) & 0xff) / 255
    const envelope = Math.sin((index / (BARS - 1)) * Math.PI) * 0.5 + 0.5
    return Math.max(0.2, Math.min(1, random * 0.7 * envelope + 0.25))
  })
}

export function VoiceBubble({
  id,
  mediaUrl,
  durationMs,
  mine,
}: {
  id: string
  mediaUrl: string
  durationMs: number | null
  mine: boolean
}) {
  const { colors } = useTheme()
  const soundRef = useRef<Audio.Sound | null>(null)
  const [loading, setLoading] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [position, setPosition] = useState(0)
  const [total, setTotal] = useState(durationMs ?? 0)
  const [failed, setFailed] = useState(false)
  const bars = useMemo(() => waveform(id), [id])

  useEffect(() => {
    return () => {
      void soundRef.current?.unloadAsync()
    }
  }, [])

  function onStatus(status: AVPlaybackStatus) {
    if (!status.isLoaded) return
    setPlaying(status.isPlaying)
    setPosition(status.positionMillis)
    if (status.durationMillis) setTotal(status.durationMillis)
    if (status.didJustFinish) {
      setPlaying(false)
      setPosition(0)
      void soundRef.current?.setPositionAsync(0)
    }
  }

  async function toggle() {
    try {
      if (!soundRef.current) {
        setLoading(true)
        const auth = await getStoredAuth()
        await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true })
        const uri = mediaUrl.startsWith('http') ? mediaUrl : `${API_BASE}${mediaUrl}`
        const { sound } = await Audio.Sound.createAsync(
          { uri, headers: auth?.accessToken ? { Authorization: `Bearer ${auth.accessToken}` } : undefined },
          { shouldPlay: true, progressUpdateIntervalMillis: 200 },
          onStatus,
        )
        soundRef.current = sound
        return
      }
      const status = await soundRef.current.getStatusAsync()
      if (status.isLoaded && status.isPlaying) {
        await soundRef.current.pauseAsync()
      } else {
        await soundRef.current.playAsync()
      }
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  const progress = total > 0 ? Math.min(1, position / total) : 0
  const played = Math.round(progress * BARS)
  const tint = mine ? colors.white : colors.accent

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => void toggle()}
        disabled={loading || failed}
        style={[styles.play, { backgroundColor: mine ? colors.white : colors.accent }]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={mine ? colors.accent : colors.white} />
        ) : (
          <Ionicons
            name={failed ? 'alert' : playing ? 'pause' : 'play'}
            size={18}
            color={mine ? colors.accent : colors.white}
            style={!playing && !failed ? { marginLeft: 2 } : undefined}
          />
        )}
      </Pressable>
      <View style={styles.body}>
        <View style={styles.wave}>
          {bars.map((height, index) => (
            <View
              key={index}
              style={[styles.bar, { height: `${height * 100}%`, backgroundColor: tint, opacity: index < played ? 1 : 0.35 }]}
            />
          ))}
        </View>
        <Text style={[styles.time, { color: mine ? colors.bubbleMineMuted : colors.muted }]}>
          {failed ? 'Недоступно' : formatDuration(playing || position > 0 ? position : total)}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minWidth: 210, paddingVertical: 2 },
  play: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  body: { flex: 1, gap: 4 },
  wave: { height: 22, flexDirection: 'row', alignItems: 'center', gap: 2 },
  bar: { flex: 1, borderRadius: 2 },
  time: { fontSize: 11, fontVariant: ['tabular-nums'] },
})
