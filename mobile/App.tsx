import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider, useAuth } from './src/context/AuthContext'
import { ChatScreen } from './src/screens/ChatScreen'
import { HomeScreen, type OpenedChat } from './src/screens/HomeScreen'
import { LoginScreen } from './src/screens/LoginScreen'
import { RegisterScreen } from './src/screens/RegisterScreen'
import { ThemeProvider, useTheme } from './src/context/ThemeContext'

function Root() {
  const { user, booting } = useAuth()
  const { colors } = useTheme()
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [chat, setChat] = useState<OpenedChat | null>(null)

  if (booting) {
    return (
      <View style={[styles.center, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    )
  }

  if (!user) {
    return authMode === 'login' ? (
      <LoginScreen onGoRegister={() => setAuthMode('register')} />
    ) : (
      <RegisterScreen onGoLogin={() => setAuthMode('login')} />
    )
  }

  if (chat) {
    return (
      <ChatScreen chat={chat} onBack={() => setChat(null)} />
    )
  }

  return (
    <HomeScreen onOpenChat={setChat} />
  )
}

function ThemedStatusBar() {
  const { scheme } = useTheme()
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedStatusBar />
          <Root />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
