import { useState, useEffect } from 'react'
import Sidebar from './Sidebar'
import { supabase } from '../lib/supabase'
import {
  LayoutDashboard, MessageSquare, FileText, Wallet, Calculator,
  Users, CalendarDays, Settings, Menu, Zap, User,
} from 'lucide-react'

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  chat: MessageSquare,
  documents: FileText,
  income: Wallet,
  tax: Calculator,
  employees: Users,
  calendar: CalendarDays,
  settings: Settings,
}

const NAV_LABELS = {
  dashboard: 'Дашборд',
  chat: 'ИИ-Бухгалтер',
  documents: 'Документы',
  income: 'Доходы и расходы',
  tax: 'Налоги',
  employees: 'Сотрудники',
  calendar: 'Календарь',
  settings: 'Настройки',
}

export default function Layout({ children, activeTab, setTab }) {
  const [now, setNow] = useState(new Date())
  const [company, setCompany] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    supabase.from('settings').select('company').limit(1).maybeSingle().then(({ data }) => {
      if (data?.company) setCompany(data.company)
    })
  }, [activeTab])

  const dateStr = now.toLocaleDateString('ru-RU', {
    weekday: 'short', day: 'numeric', month: 'long',
  })
  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })

  const Icon = NAV_ICONS[activeTab] || LayoutDashboard

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {mobileOpen && <div className="mobile-overlay" onClick={() => setMobileOpen(false)} />}

      <Sidebar
        activeTab={activeTab}
        setTab={setTab}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        <header style={{
          padding: '0 24px',
          height: 'var(--topbar-height)',
          borderBottom: '1px solid var(--border)',
          background: 'rgba(10,13,20,.85)',
          backdropFilter: 'blur(16px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="btn-icon"
              onClick={() => setMobileOpen(true)}
              style={{ display: 'none', border: 'none', background: 'none' }}
              id="mobile-menu-btn"
            >
              <Menu size={20} />
            </button>
            <Icon size={18} style={{ color: 'var(--accent)' }} />
            <span style={{ fontSize: 14, color: 'var(--muted)', fontWeight: 600 }}>
              {NAV_LABELS[activeTab]}
            </span>
            {company && (
              <span style={{
                fontSize: 12, color: '#7cb3ff', background: 'var(--accent-glow)',
                border: '1px solid rgba(79,142,247,0.15)', borderRadius: 20,
                padding: '3px 10px', fontWeight: 500,
              }}>
                {company}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'var(--green-dim)', border: '1px solid rgba(52,211,153,0.2)',
              borderRadius: 20, padding: '4px 12px',
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%', background: 'var(--green)',
                display: 'inline-block', boxShadow: '0 0 6px var(--green)',
                animation: 'pulse 2s infinite',
              }} />
              <Zap size={12} style={{ color: 'var(--green)' }} />
              <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>ИИ онлайн</span>
            </div>

            <span style={{ fontSize: 12, color: 'var(--muted-dark)' }}>
              {dateStr} · {timeStr}
            </span>

            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'linear-gradient(135deg,var(--purple-dim),var(--purple))',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <User size={15} color="#fff" />
            </div>
          </div>
        </header>

        <main style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </main>
      </div>

      <style>{`
        @media (max-width: 768px) {
          #mobile-menu-btn { display: flex !important; }
        }
      `}</style>
    </div>
  )
}
