import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthLayout } from '../components/AuthLayout'
import { Field } from '../components/Field'
import { LockIcon, LogoMark, MailIcon, UserIcon } from '../components/Icons'
import { useAuth } from '../context/AuthContext'
import { ru } from '../i18n/ru'

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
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
      await register(username.trim(), email.trim(), password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : ru.registerFailed)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth-card" onSubmit={onSubmit}>
        <header>
          <LogoMark size={44} />
          <h1>{ru.registerTitle}</h1>
          <p className="muted">{ru.registerSubtitleShort}</p>
        </header>
        {error && <div className="banner error">{error}</div>}
        <Field
          label={ru.username}
          icon={<UserIcon size={18} />}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          placeholder="username"
          minLength={3}
          autoFocus
          required
        />
        <Field
          label={ru.email}
          icon={<MailIcon size={18} />}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          placeholder="you@mail.com"
          required
        />
        <Field
          label={ru.password}
          icon={<LockIcon size={18} />}
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          placeholder="Минимум 8 символов"
          minLength={8}
          required
        />
        <button type="submit" className="btn block" disabled={loading}>
          {loading ? ru.creatingAccount : ru.createAccount}
        </button>
        <p className="auth-footer">
          {ru.alreadyHaveAccount} <Link to="/login">{ru.signInLink}</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
