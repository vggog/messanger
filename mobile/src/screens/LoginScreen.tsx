import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BrandMark, ErrorBanner, Field, Glow, PrimaryButton } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { ru } from '../i18n'
import { useStyles } from '../context/ThemeContext'
import type { Palette } from '../theme'

export function LoginScreen({ onGoRegister }: { onGoRegister: () => void }) {
  const { login } = useAuth()
  const insets = useSafeAreaInsets()
  const styles = useStyles(makeStyles)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit() {
    if (!username.trim() || !password) return
    setError(null)
    setLoading(true)
    try {
      await login(username.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Glow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 56, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <BrandMark size={72} />
          <Text style={styles.title}>С возвращением</Text>
          <Text style={styles.subtitle}>Войдите, чтобы продолжить</Text>
        </View>

        <View style={styles.card}>
          {error ? <ErrorBanner>{error}</ErrorBanner> : null}
          <Field
            label={ru.username}
            icon="person-outline"
            placeholder="username"
            autoCapitalize="none"
            autoCorrect={false}
            value={username}
            onChangeText={setUsername}
            returnKeyType="next"
          />
          <Field
            label={ru.password}
            icon="lock-closed-outline"
            placeholder="••••••••"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            returnKeyType="done"
            onSubmitEditing={() => void onSubmit()}
          />
          <PrimaryButton title={ru.signIn} onPress={() => void onSubmit()} loading={loading} style={styles.submit} />
        </View>

        <Pressable onPress={onGoRegister} hitSlop={12} style={styles.linkWrap}>
          <Text style={styles.link}>
            Нет аккаунта? <Text style={styles.linkStrong}>Зарегистрироваться</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.bg },
    content: { paddingHorizontal: 24, flexGrow: 1 },
    brand: { alignItems: 'center', gap: 10, marginBottom: 36 },
    title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 10 },
    subtitle: { color: colors.muted, fontSize: 15, textAlign: 'center' },
    card: { gap: 16 },
    submit: { marginTop: 8 },
    linkWrap: { paddingVertical: 24, alignItems: 'center', marginTop: 'auto' },
    link: { color: colors.muted, fontSize: 15 },
    linkStrong: { color: colors.accent, fontWeight: '700' },
  })
