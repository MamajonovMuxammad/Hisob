import { useEffect, useState, useRef } from 'react'
import { supabase } from '../lib/supabase'
import {
  Cpu, BarChart3, Phone, ArrowRight, Shield, Zap,
  FileText, Users, Calculator, ExternalLink,
} from 'lucide-react'

export default function LandingPage({ onLoggedIn }) {
  const [scrolled, setScrolled] = useState(false)
  const [authMode, setAuthMode] = useState(null)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const parallaxRef = useRef(null)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50)
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translateY(${window.scrollY * 0.4}px)`
      }
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleGoogleLogin = async () => {
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
    if (error) setError(error.message)
    setLoading(false)
  }

  const handlePhoneLogin = async () => {
    if (!phone) return setError('Введите номер телефона')
    setLoading(true); setError('')
    const { error } = await supabase.auth.signInWithOtp({ phone: phone.replace(/[^0-9+]/g, '') })
    if (error) { setError(error.message); setLoading(false) }
    else { setOtpSent(true); setLoading(false) }
  }

  const handleVerifyOtp = async () => {
    if (!otp) return setError('Введите код из СМС')
    setLoading(true); setError('')
    const { data, error } = await supabase.auth.verifyOtp({ phone: phone.replace(/[^0-9+]/g, ''), token: otp, type: 'sms' })
    if (error) setError(error.message)
    if (data?.session) onLoggedIn(data.session)
    setLoading(false)
  }

  const features = [
    { icon: Calculator, title: 'Налоговый калькулятор', desc: 'УСН 4%, 6%, ОСН — автоматический расчёт по законам РУз' },
    { icon: FileText, title: 'Генерация документов', desc: 'Счета, акты, накладные, договоры через ИИ' },
    { icon: Users, title: 'Управление сотрудниками', desc: 'Расчётные листы, зарплатные ведомости, НДФЛ/ИНПС' },
    { icon: BarChart3, title: 'Финансовый учёт', desc: 'Доходы, расходы, прибыль — наглядные графики' },
  ]

  return (
    <div className="landing-page">
      <header className={`landing-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="landing-container header-inner">
          <div className="logo-glow" style={{ fontSize: 24, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Cpu size={28} style={{ color: 'var(--accent)' }} />
            Hisob.<span style={{ color: 'var(--accent)' }}>AI</span>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button className="btn btn-ghost" onClick={() => document.getElementById('about').scrollIntoView({ behavior: 'smooth' })}>О нас</button>
            <button className="btn btn-primary" onClick={() => setAuthMode('choice')} style={{ borderRadius: 30, padding: '10px 24px' }}>
              Вход / Регистрация
            </button>
          </div>
        </div>
      </header>

      <section className="hero-section">
        <div className="parallax-bg" ref={parallaxRef}></div>
        <div className="glow-sphere s1"></div>
        <div className="glow-sphere s3"></div>
        <div className="landing-container hero-content">
          <span className="badge badge-purple slide-up" style={{ marginBottom: 24, padding: '8px 20px', fontSize: 13 }}>
            <Zap size={14} /> Автоматизация бухгалтерии 2026
          </span>
          <h1 className="hero-title slide-up">Искусственный интеллект<br />в роли вашего главного бухгалтера</h1>
          <p className="hero-subtitle slide-up fade-in" style={{ animationDelay: '0.2s' }}>
            Hisob.AI — революционная платформа для управления финансами, налогами и документооборотом в Узбекистане.
            Делегируйте рутину нейросетям и сосредоточьтесь на развитии бизнеса.
          </p>
          <div className="slide-up fade-in" style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 40, animationDelay: '0.4s' }}>
            <button className="btn btn-primary btn-lg pulse-shadow" onClick={() => setAuthMode('choice')}>
              Начать бесплатно <ArrowRight size={18} />
            </button>
          </div>

          <div className="hero-dashboard-mockup slide-up fade-in" style={{ animationDelay: '0.6s', marginTop: 60 }}>
            <div className="mockup-header"><span className="dot" /><span className="dot" /><span className="dot" /></div>
            <div className="mockup-body mockup-glass">
              <div style={{ padding: 40, textAlign: 'center' }}>
                <BarChart3 size={64} style={{ color: 'var(--accent)', marginBottom: 20 }} />
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#fff', marginBottom: 10 }}>Финансовый отчёт сгенерирован</h2>
                <p style={{ color: 'var(--muted)' }}>Ваши налоги, сотрудники и счета-фактуры синхронизированы в реальном времени.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="about" style={{ padding: '80px 0', borderTop: '1px solid var(--border)' }}>
        <div className="landing-container">
          <div className="split-layout">
            <div className="split-text slide-up">
              <h2 style={{ fontSize: 42, fontWeight: 800, marginBottom: 24, color: '#fff' }}>Кто мы и что мы делаем?</h2>
              <p style={{ fontSize: 18, color: 'var(--muted)', lineHeight: 1.8, marginBottom: 20 }}>
                В современном мире малый бизнес тратит до 30% времени на бумажную волокиту и споры с налоговой.
                <strong> Hisob.AI</strong> — первый в СНГ ИИ-бухгалтер, обученный на свежей налоговой базе Республики Узбекистан.
              </p>
              <p style={{ fontSize: 18, color: 'var(--muted)', lineHeight: 1.8 }}>
                Наша нейросеть анализирует ваши нужды, консультирует как специалист с 20-летним стажем и страхует от пени и штрафов.
              </p>
            </div>
            <div className="split-visual">
              <div className="glass-card stat-card stat-blue" style={{ padding: 24, borderRadius: 'var(--radius-lg)', maxWidth: 340 }}>
                <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--accent)' }}>0</div>
                <div style={{ color: 'var(--muted)', marginTop: 10 }}>Ошибок в расчётах налогов</div>
              </div>
              <div className="glass-card stat-card stat-purple" style={{ padding: 24, borderRadius: 'var(--radius-lg)', maxWidth: 340, marginTop: 20, transform: 'translateX(-40px)' }}>
                <div style={{ fontSize: 40, fontWeight: 800, color: 'var(--purple)' }}>10x</div>
                <div style={{ color: 'var(--muted)', marginTop: 10 }}>Ускорение документооборота</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: '80px 0', background: 'var(--bg-dark)' }}>
        <div className="landing-container">
          <h2 style={{ textAlign: 'center', fontSize: 36, fontWeight: 800, marginBottom: 60, color: '#fff' }}>Возможности</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 24 }}>
            {features.map(f => (
              <div key={f.title} className="card" style={{ padding: 28, transition: 'transform .3s, box-shadow .3s' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-5px)'; e.currentTarget.style.boxShadow = 'var(--shadow-lg)' }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}
              >
                <f.icon size={36} style={{ color: 'var(--accent)', marginBottom: 16 }} />
                <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 10, color: '#fff' }}>{f.title}</h3>
                <p style={{ color: 'var(--muted)', fontSize: 14, lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '40px 0', borderTop: '1px solid var(--border)', marginTop: 40 }}>
        <div className="landing-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: 14 }}>
            <Cpu size={16} style={{ color: 'var(--accent)' }} /> Hisob.AI · {new Date().getFullYear()}
          </div>
          <a href="https://my.soliq.uz" target="_blank" rel="noreferrer"
            style={{ color: 'var(--accent)', textDecoration: 'none', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
            <ExternalLink size={12} /> my.soliq.uz
          </a>
        </div>
      </footer>

      {authMode && (
        <div className="modal-overlay" style={{ backdropFilter: 'blur(10px)', zIndex: 9999 }}>
          <div className="modal slide-up" style={{ maxWidth: 420, padding: 40, textAlign: 'center' }}>
            <button className="modal-close" onClick={() => { setAuthMode(null); setOtpSent(false) }} style={{ position: 'absolute', top: 20, right: 24 }}>×</button>

            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
              <div style={{
                width: 48, height: 48, borderRadius: 'var(--radius-md)',
                background: 'var(--gradient-primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Cpu size={24} color="#fff" />
              </div>
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 800, marginBottom: 10 }}>Вход в Hisob.AI</h2>
            <p style={{ color: 'var(--muted)', fontSize: 14, marginBottom: 30 }}>Войдите, чтобы сохранить свои данные</p>

            {error && <div className="alert alert-warning" style={{ marginBottom: 20, textAlign: 'left' }}><Shield size={14} /> {error}</div>}

            {authMode === 'choice' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <button className="btn" onClick={handleGoogleLogin} style={{
                  padding: 14, background: '#fff', color: '#000', border: '1px solid #ddd',
                  fontWeight: 600, borderRadius: 'var(--radius-md)',
                }}>
                  Продолжить с Google
                </button>
                <div style={{ margin: '10px 0', color: 'var(--muted-dark)', fontSize: 13 }}>ИЛИ</div>
                <button className="btn btn-ghost" onClick={() => setAuthMode('phone')} style={{ padding: 14, background: 'var(--bg-card)' }}>
                  <Phone size={16} /> Войти по номеру телефона
                </button>
              </div>
            )}

            {authMode === 'phone' && !otpSent && (
              <div style={{ textAlign: 'left' }}>
                <label className="label">Номер телефона</label>
                <input className="input" placeholder="+998 90 123 45 67" value={phone} onChange={e => setPhone(e.target.value)} />
                <button className="btn btn-primary" onClick={handlePhoneLogin} disabled={loading} style={{ width: '100%', marginTop: 20, padding: 14 }}>
                  {loading ? 'Отправка...' : 'Получить СМС код'}
                </button>
              </div>
            )}

            {authMode === 'phone' && otpSent && (
              <div style={{ textAlign: 'left' }}>
                <label className="label">СМС код отправлен на {phone}</label>
                <input className="input" placeholder="Введите код" value={otp} onChange={e => setOtp(e.target.value)} />
                <button className="btn btn-primary" onClick={handleVerifyOtp} disabled={loading} style={{ width: '100%', marginTop: 20, padding: 14 }}>
                  {loading ? 'Проверка...' : 'Подтвердить и войти'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
