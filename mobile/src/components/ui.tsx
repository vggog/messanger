import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState, type ComponentProps, type ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native'
import { useStyles, useTheme } from '../context/ThemeContext'
import { accentShadow, radius, type Palette } from '../theme'
import type { ChatType } from '../types'
import { avatarGradient, initials } from '../ui'

export type IconName = ComponentProps<typeof Ionicons>['name']

const DIAGONAL = { start: { x: 0, y: 0 }, end: { x: 1, y: 1 } } as const

export function Avatar({ name, size = 48, type = 'DIRECT' }: { name: string; size?: number; type?: ChatType }) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  const badge = Math.round(size * 0.4)
  return (
    <View style={{ width: size, height: size }}>
      <LinearGradient
        colors={avatarGradient(name)}
        {...DIAGONAL}
        style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}
      >
        <Text style={[styles.avatarText, { fontSize: size * 0.34 }]}>{initials(name)}</Text>
      </LinearGradient>
      {type !== 'DIRECT' ? (
        <View style={[styles.avatarBadge, { width: badge, height: badge, borderRadius: badge / 2 }]}>
          <Ionicons name={type === 'CHANNEL' ? 'megaphone' : 'people'} size={badge * 0.55} color={colors.textSoft} />
        </View>
      ) : null}
    </View>
  )
}

/** Brand mark shared with web/desktop: gradient tile, white chat bubble, three accent dots. */
export function BrandMark({ size = 64 }: { size?: number }) {
  const { colors } = useTheme()
  const dot = Math.max(3, Math.round(size * 0.085))
  return (
    <LinearGradient
      colors={colors.accentGradient}
      {...DIAGONAL}
      style={[
        accentShadow(colors),
        { width: size, height: size, borderRadius: size * 0.31, alignItems: 'center', justifyContent: 'center' },
      ]}
    >
      <Ionicons name="chatbubble" size={size * 0.62} color={colors.white} style={{ marginTop: size * 0.04 }} />
      <View style={{ position: 'absolute', flexDirection: 'row', gap: dot * 0.9, top: size * 0.44 }}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={{ width: dot, height: dot, borderRadius: dot / 2, backgroundColor: colors.accent }} />
        ))}
      </View>
    </LinearGradient>
  )
}

export function Field({ label, icon, style, ...props }: TextInputProps & { label: string; icon: IconName }) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  const [focused, setFocused] = useState(false)
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.field, focused && styles.fieldFocused]}>
        <Ionicons name={icon} size={18} color={focused ? colors.accent : colors.muted} />
        <TextInput
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          {...props}
          style={[styles.fieldInput, style]}
          onFocus={(event) => {
            setFocused(true)
            props.onFocus?.(event)
          }}
          onBlur={(event) => {
            setFocused(false)
            props.onBlur?.(event)
          }}
        />
      </View>
    </View>
  )
}

export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
}: {
  title: string
  onPress: () => void
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  const off = disabled || loading
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [styles.buttonWrap, !off && accentShadow(colors), off && styles.disabled, pressed && styles.pressed, style]}
    >
      <LinearGradient colors={colors.accentGradient} {...DIAGONAL} style={styles.button}>
        {loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>{title}</Text>}
      </LinearGradient>
    </Pressable>
  )
}

/** Round gradient action button (send / mic), same as `.send-btn` on web and desktop. */
export function RoundAction({
  icon,
  onPress,
  disabled,
  danger,
  loading,
  accessibilityLabel,
}: {
  icon: IconName
  onPress: () => void
  disabled?: boolean
  danger?: boolean
  loading?: boolean
  accessibilityLabel?: string
}) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [pressed && styles.pressedRound, disabled && styles.disabled]}
    >
      <LinearGradient
        colors={danger ? [colors.danger, colors.danger] : colors.accentGradient}
        {...DIAGONAL}
        style={styles.round}
      >
        {loading ? (
          <ActivityIndicator color={colors.white} size="small" />
        ) : (
          <Ionicons name={icon} size={21} color={colors.white} style={icon === 'send' ? { marginLeft: 3 } : undefined} />
        )}
      </LinearGradient>
    </Pressable>
  )
}

export function IconButton({
  icon,
  onPress,
  size = 22,
  color,
  style,
  disabled,
  accessibilityLabel,
}: {
  icon: IconName
  onPress: () => void
  size?: number
  color?: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
  accessibilityLabel?: string
}) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed, disabled && styles.disabled, style]}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.textSoft} />
    </Pressable>
  )
}

export function ErrorBanner({ children }: { children: ReactNode }) {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  return (
    <View style={styles.error}>
      <Ionicons name="alert-circle" size={18} color={colors.danger} />
      <Text style={styles.errorText}>{children}</Text>
    </View>
  )
}

/** Soft accent glow behind auth screens (web uses the same radial glows on narrow screens). */
export function Glow() {
  const styles = useStyles(makeStyles)
  const { colors } = useTheme()
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.blob, { top: -140, left: -90, backgroundColor: colors.accent2, opacity: colors.glowOpacity[0] }]} />
      <View style={[styles.blob, { top: -60, right: -150, backgroundColor: colors.accent, opacity: colors.glowOpacity[1] }]} />
    </View>
  )
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    avatar: { alignItems: 'center', justifyContent: 'center' },
    avatarText: { color: colors.white, fontWeight: '800', letterSpacing: 0.3 },
    avatarBadge: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.bg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fieldWrap: { gap: 6 },
    fieldLabel: { color: colors.textSoft, fontSize: 13, fontWeight: '600', marginLeft: 4 },
    field: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 54,
      paddingHorizontal: 16,
      borderRadius: radius.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.surface2,
    },
    fieldFocused: { borderColor: colors.accent, backgroundColor: colors.surface },
    fieldInput: { flex: 1, color: colors.text, fontSize: 16, paddingVertical: 14 },
    buttonWrap: { borderRadius: radius.lg },
    button: {
      minHeight: 54,
      borderRadius: radius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    pressed: { transform: [{ scale: 0.98 }], opacity: 0.92 },
    pressedRound: { transform: [{ scale: 0.94 }] },
    disabled: { opacity: 0.5 },
    buttonText: { color: colors.white, fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
    round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    iconBtn: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconBtnPressed: { backgroundColor: colors.surface3 },
    error: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      borderRadius: radius.md,
      backgroundColor: colors.dangerSoft,
    },
    errorText: { color: colors.danger, flex: 1, fontSize: 14, lineHeight: 19 },
    blob: { position: 'absolute', width: 340, height: 340, borderRadius: 170 },
  })
