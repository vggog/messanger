import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Field } from '../components/Field'
import { LockIcon, LogoMark, UserIcon } from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { ru } from '../i18n-ru'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (user) {
    return <Navigate to="/" replace />
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.loginFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-card" onSubmit={onSubmit}>
        <header>
          <LogoMark size={44} />
          <h1>{ru.welcomeBack}</h1>
          <p className="muted">{ru.signInSubtitle}</p>
        </header>
        {error && <div className="banner error">{error}</div>}
        <Field
          label={ru.username}
          icon={<UserIcon size={18} />}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          placeholder="username"
          autoFocus
          required
        />
        <Field
          label={ru.password}
          icon={<LockIcon size={18} />}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="••••••••"
          required
        />
        <button type="submit" className="btn block" disabled={loading}>
          {loading ? ru.signingIn : ru.signIn}
        </button>
        <p className="auth-footer">
          {ru.noAccount} <Link to="/register">{ru.createAccount}</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
