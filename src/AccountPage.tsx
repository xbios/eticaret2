import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, LogOut, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import MainNav from './MainNav'
import { StorefrontApiError, storefrontRequest, type StorefrontUser } from './storefrontApi'
import './account.css'

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Beklenmeyen bir hata oluştu.'
}

export default function AccountPage() {
  const [user, setUser] = useState<StorefrontUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    storefrontRequest<{ user: StorefrontUser }>('/api/auth/me')
      .then(({ user: currentUser }) => {
        setUser(currentUser)
        setFullName(currentUser.fullName)
        setEmail(currentUser.email)
        setPhone(currentUser.phone ?? '')
      })
      .catch((loadError: unknown) => {
        if (!(loadError instanceof StorefrontApiError && loadError.status === 401)) {
          setError(getErrorMessage(loadError))
        }
      })
      .finally(() => setCheckingSession(false))
  }, [])

  const handleAuthentication = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSubmitting(true)
    try {
      const registering = mode === 'register'
      const result = await storefrontRequest<{ user: StorefrontUser }>(
        registering ? '/api/auth/register' : '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(
            registering ? { fullName, email, phone, password } : { email, password },
          ),
        },
      )
      setUser(result.user)
      setFullName(result.user.fullName)
      setEmail(result.user.email)
      setPhone(result.user.phone ?? '')
      setPassword('')
      setNotice(registering ? 'Hesabınız oluşturuldu.' : 'Giriş yaptınız.')
    } catch (submitError: unknown) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleProfileUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setIsSubmitting(true)
    try {
      const result = await storefrontRequest<{ user: StorefrontUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, phone }),
      })
      setUser(result.user)
      setFullName(result.user.fullName)
      setPhone(result.user.phone ?? '')
      setNotice('Profil bilgileriniz güncellendi.')
    } catch (submitError: unknown) {
      setError(getErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    setError('')
    setNotice('')
    setIsSubmitting(true)
    try {
      await storefrontRequest<void>('/api/auth/logout', { method: 'POST' })
      setUser(null)
      setMode('login')
      setPhone('')
      setPassword('')
      setNotice('Oturumunuz kapatıldı.')
    } catch (logoutError: unknown) {
      setError(getErrorMessage(logoutError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="account-page">
      <header className="account-header">
        <Link className="brand" to="/" aria-label="KARTON ana sayfa">KARTON</Link>
        <MainNav />
        <Link className="account-back-link" to="/"><ArrowLeft size={16} /> Mağazaya dön</Link>
      </header>
      <main className="account-content">
        <section className="account-card">
          <div className="account-mark"><ShieldCheck size={23} /></div>
          {checkingSession ? (
            <p className="account-copy" role="status">Oturum kontrol ediliyor...</p>
          ) : user && user.role !== 'customer' ? (
            <>
              <p className="account-kicker">KARTON / HESAP</p>
              <h1>Yönetim hesabı</h1>
              <p className="account-copy">Bu oturum müşteri hesabı değil. Yönetim alanına devam edebilirsiniz.</p>
              <Link className="account-primary-button" to="/admin">Yönetim paneli</Link>
            </>
          ) : user ? (
            <>
              <p className="account-kicker">KARTON / HESABIM</p>
              <h1>Profil bilgilerim</h1>
              <p className="account-copy">Hesap bilgilerinizi buradan güncelleyebilirsiniz.</p>
              <form className="account-form" onSubmit={handleProfileUpdate}>
                <label>
                  Ad soyad
                  <input
                    autoComplete="name"
                    minLength={2}
                    maxLength={120}
                    required
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </label>
                <label>
                  E-posta
                  <input type="email" autoComplete="email" value={user.email} readOnly />
                </label>
                <label>
                  Telefon
                  <input
                    type="tel"
                    autoComplete="tel"
                    minLength={7}
                    maxLength={30}
                    required
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </label>
                <button className="account-primary-button" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Kaydediliyor...' : 'Profili güncelle'}
                </button>
              </form>
              <button
                className="account-secondary-button"
                type="button"
                onClick={() => void handleLogout()}
                disabled={isSubmitting}
              >
                <LogOut size={16} /> Oturumu kapat
              </button>
            </>
          ) : (
            <>
              <p className="account-kicker">KARTON / HESABIM</p>
              <h1>{mode === 'login' ? 'Tekrar hoş geldiniz' : 'Hesabınızı oluşturun'}</h1>
              <p className="account-copy">
                {mode === 'login'
                  ? 'Hesabınıza giriş yaparak profilinizi yönetin.'
                  : 'Kayıt için ad soyad, e-posta, telefon ve en az 12 karakterli parola gerekir.'}
              </p>
              {error && <p className="account-error" role="alert">{error}</p>}
              {notice && <p className="account-notice" role="status">{notice}</p>}
              <form className="account-form" onSubmit={handleAuthentication}>
                {mode === 'register' && (
                  <>
                    <label>
                      Ad soyad
                      <input
                        autoComplete="name"
                        minLength={2}
                        maxLength={120}
                        required
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                      />
                    </label>
                    <label>
                      Telefon
                      <input
                        type="tel"
                        autoComplete="tel"
                        minLength={7}
                        maxLength={30}
                        required
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                      />
                    </label>
                  </>
                )}
                <label>
                  E-posta
                  <input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <label>
                  Parola
                  <input
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'register' ? 12 : undefined}
                    maxLength={200}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                  />
                </label>
                <button className="account-primary-button" type="submit" disabled={isSubmitting}>
                  {isSubmitting
                    ? 'Lütfen bekleyin...'
                    : mode === 'login' ? 'Giriş yap' : 'Hesap oluştur'}
                </button>
              </form>
              <button
                className="account-mode-toggle"
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login')
                  setError('')
                  setNotice('')
                }}
              >
                {mode === 'login' ? 'Hesabınız yok mu? Kayıt olun' : 'Zaten hesabınız var mı? Giriş yapın'}
              </button>
            </>
          )}
          {error && user && <p className="account-error" role="alert">{error}</p>}
          {notice && user && <p className="account-notice" role="status">{notice}</p>}
          <Link className="account-admin-link" to="/admin">Yönetim paneli</Link>
        </section>
      </main>
    </div>
  )
}
