import Constants from 'expo-constants'

const extra = (Constants.expoConfig?.extra ?? {}) as {
  authBaseUrl?: string
  apiBaseUrl?: string
  wsBaseUrl?: string
}

// Android emulator: 10.0.2.2 -> host localhost
// iOS simulator: localhost
// Physical device: set your PC LAN IP in app.json extra
export const AUTH_BASE = extra.authBaseUrl ?? 'http://localhost:8081'
export const API_BASE = extra.apiBaseUrl ?? 'http://localhost:8080'
export const WS_BASE = extra.wsBaseUrl ?? 'ws://localhost:8080'
