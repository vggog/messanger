import type { ReactNode } from 'react'
import { ru } from '../i18n/ru'
import { ChatIcon, MegaphoneIcon, MicIcon } from './Icons'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <section className="auth-hero" aria-hidden>
        <div className="auth-brand">
          <span className="logo-white">
            <ChatIcon size={22} />
          </span>
          {ru.appName}
        </div>

        <div>
          <h2>Общайтесь легко.</h2>
          <p>{ru.authTagline}</p>
          <ul className="auth-features">
            <li>
              <span className="feature-icon">
                <ChatIcon size={18} />
              </span>
              {ru.authFeatureRealtime}
            </li>
            <li>
              <span className="feature-icon">
                <MicIcon size={18} />
              </span>
              {ru.authFeatureVoice}
            </li>
            <li>
              <span className="feature-icon">
                <MegaphoneIcon size={18} />
              </span>
              {ru.authFeatureChannels}
            </li>
          </ul>
        </div>

        <div className="auth-bubbles">
          <span>Привет! Ты уже здесь? 👋</span>
          <span>Да, только что зарегистрировался</span>
          <span>Отлично, создаю группу 🔥</span>
        </div>
      </section>

      <section className="auth-form-wrap">{children}</section>
    </div>
  )
}
