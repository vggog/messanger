import { useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BrandMark, ErrorBanner, Field, Glow, IconButton, PrimaryButton } from '../components/ui'
import { useAuth } from '../context/AuthContext'
import { ru } from '../i18n'
import { useStyles } from '../context/ThemeContext'
import type { Palette } from '../theme'

export function RegisterScreen({ onGoLogin }: { onGoLogin: () => void }) {
  const { register } = useAuth()
  const insets = useSafeAreaInsets()
  const styles = useStyles(makeStyles)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onRegister() {
    if (!username.trim() || !email.trim() || password.length < 8) {
      setError('Заполните все поля. Пароль от 8 символов.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      await register(username.trim(), email.trim(), password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Glow />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <IconButton icon="chevron-back" onPress={onGoLogin} style={styles.back} accessibilityLabel={ru.back} />

        <View style={styles.head}>
          <BrandMark size={64} />
          <Text style={styles.title}>{ru.register}</Text>
          <Text style={styles.subtitle}>Создайте аккаунт и сразу войдите</Text>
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
          />
          <Field
            label={ru.email}
            icon="mail-outline"
            placeholder="you@mail.com"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label={ru.password}
            icon="lock-closed-outline"
            placeholder="Минимум 8 символов"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={() => void onRegister()}
          />
          <PrimaryButton title="Зарегистрироваться" onPress={() => void onRegister()} loading={loading} style={styles.submit} />
        </View>

        <Pressable onPress={onGoLogin} hitSlop={12} style={styles.linkWrap}>
          <Text style={styles.link}>
            Уже есть аккаунт? <Text style={styles.linkStrong}>{ru.signIn}</Text>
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
    back: { marginLeft: -8, marginBottom: 8, backgroundColor: colors.surface2 },
    head: { alignItems: 'center', gap: 8, marginBottom: 28 },
    title: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 10 },
    subtitle: { color: colors.muted, fontSize: 15, textAlign: 'center' },
    card: { gap: 16 },
    submit: { marginTop: 8 },
    linkWrap: { paddingVertical: 24, alignItems: 'center', marginTop: 'auto' },
    link: { color: colors.muted, fontSize: 15 },
    linkStrong: { color: colors.accent, fontWeight: '700' },
  })
