import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
  LayoutDashboard, MessageSquare, FileText, Wallet, Calculator,
  Users, CalendarDays, Settings, LogOut, ExternalLink,
  ChevronsLeft, ChevronsRight, Cpu,
} from 'lucide-react'

const NAV = [
  { id: 'dashboard',  icon: LayoutDashboard, label: 'Дашборд' },
  { id: 'chat',       icon: MessageSquare,   label: 'ИИ-Бухгалтер' },
  { id: 'documents',  icon: FileText,        label: 'Документы' },
  { id: 'income',     icon: Wallet,          label: 'Доходы и расходы' },
  { id: 'tax',        icon: Calculator,      label: 'Налоги' },
  { id: 'employees',  icon: Users,           label: 'Сотрудники' },
  { id: 'calendar',   icon: CalendarDays,    label: 'Календарь' },
  { id: 'settings',   icon: Settings,        label: 'Настройки' },
]

export default function Sidebar({ activeTab, setTab, collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const [company, setCompany] = useState('')

  useEffect(() => {
    supabase.from('settings').select('company').limit(1).maybeSingle().then(({ data }) => {
      if (data?.company) setCompany(data.company)
    })
  }, [activeTab])

  const handleNav = (id) => {
    setTab(id)
    setMobileOpen?.(false)
  }

  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
      <div style={{ padding: '8px 6px 20px' }}>
        <div className="sidebar-logo-wrap" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '4px 8px' }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: 'var(--gradient-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <Cpu size={20} color="#fff" />
          </div>
          <div className="sidebar-logo-text">
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: 0.3, color: 'var(--text-bright)' }}>Hisob.AI</div>
            <div className="sidebar-subtitle" style={{ fontSize: 11, color: 'var(--muted)' }}>ИИ-Бухгалтер</div>
          </div>
        </div>
        {company && (
          <div className="sidebar-company" style={{
            marginTop: 12, padding: '7px 10px',
            background: 'var(--accent-glow)', borderRadius: 8,
            border: '1px solid rgba(79,142,247,0.15)',
            fontSize: 11, color: '#7cb3ff', fontWeight: 500,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}>
            {company}
          </div>
        )}
      </div>

      <nav style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV.map(n => (
          <button
            key={n.id}
            className={`nav-item${activeTab === n.id ? ' active' : ''}`}
            onClick={() => handleNav(n.id)}
            title={collapsed ? n.label : undefined}
            style={{ width: '100%', textAlign: 'left', background: 'none', fontFamily: 'inherit' }}
          >
            <n.icon size={20} />
            <span className="nav-label">{n.label}</span>
          </button>
        ))}

        <div style={{ marginTop: 'auto' }} />

        <button
          className="nav-item"
          onClick={() => setCollapsed?.(!collapsed)}
          title={collapsed ? 'Развернуть' : 'Свернуть'}
          style={{ width: '100%', textAlign: 'left', background: 'none', fontFamily: 'inherit', marginBottom: 4 }}
        >
          {collapsed ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}
          <span className="nav-label">{collapsed ? '' : 'Свернуть'}</span>
        </button>

        <button
          className="nav-item"
          onClick={() => supabase.auth.signOut()}
          style={{ width: '100%', textAlign: 'left', background: 'none', fontFamily: 'inherit', color: 'var(--red)' }}
        >
          <LogOut size={20} />
          <span className="nav-label">Выйти</span>
        </button>
      </nav>

      <div style={{ padding: '12px 8px 4px', borderTop: '1px solid var(--border)' }}>
        <div className="sidebar-footer-text" style={{ fontSize: 11, color: 'var(--muted-dark)', marginBottom: 4 }}>Узбекистан</div>
        <a
          href="https://my.soliq.uz"
          target="_blank"
          rel="noreferrer"
          className="sidebar-footer-text"
          style={{ fontSize: 11, color: 'var(--accent)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}
        >
          <ExternalLink size={12} /> my.soliq.uz
        </a>
      </div>
    </aside>
  )
}
