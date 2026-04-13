import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import {
  TrendingUp, TrendingDown, Wallet, Users, FileText,
  Calculator, MessageSquare, CalendarDays, ArrowRight, Clock, Zap,
} from 'lucide-react'

const fmt = n => Number(n || 0).toLocaleString('ru-RU')

const thisMonth = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function MiniBarChart({ data, height = 80 }) {
  const max = Math.max(...data.map(d => Math.max(d.inc, d.exp)), 1)
  const barW = 100 / data.length
  return (
    <svg viewBox={`0 0 200 ${height}`} style={{ width: '100%', height }}>
      {data.map((d, i) => {
        const x = i * (200 / data.length)
        const w = (200 / data.length) * 0.35
        const incH = (d.inc / max) * (height - 16)
        const expH = (d.exp / max) * (height - 16)
        return (
          <g key={i}>
            <rect x={x + w * 0.2} y={height - incH - 8} width={w} height={incH} rx={3}
              fill="var(--green)" opacity={0.8} />
            <rect x={x + w * 1.4} y={height - expH - 8} width={w} height={expH} rx={3}
              fill="var(--red)" opacity={0.6} />
            <text x={x + w * 1.1} y={height} fill="var(--muted-dark)" fontSize="8" textAnchor="middle">
              Н{i + 1}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export default function DashboardPage({ setTab, onNavigate }) {
  const [stats, setStats] = useState({ income: 0, expense: 0, employees: 0, docs: 0 })
  const [recentDocs, setRecentDocs] = useState([])
  const [weekData, setWeekData] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const month = thisMonth()
    const [txnRes, empRes, docRes] = await Promise.all([
      supabase.from('transactions').select('*').gte('date', month + '-01').order('date', { ascending: false }),
      supabase.from('employees').select('id', { count: 'exact', head: true }),
      supabase.from('documents').select('*').order('created_at', { ascending: false }).limit(5),
    ])

    const txns = txnRes.data || []
    const income = txns.filter(t => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expense = txns.filter(t => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)

    const getWeek = d => Math.min(4, Math.ceil(new Date(d).getDate() / 7))
    const wData = [1, 2, 3, 4].map(w => ({
      inc: txns.filter(r => r.type === 'income' && getWeek(r.date) === w).reduce((s, r) => s + Number(r.amount), 0),
      exp: txns.filter(r => r.type === 'expense' && getWeek(r.date) === w).reduce((s, r) => s + Number(r.amount), 0),
    }))

    setStats({
      income,
      expense,
      employees: empRes.count || 0,
      docs: (docRes.data || []).length,
    })
    setRecentDocs((docRes.data || []).slice(0, 4))
    setWeekData(wData)
    setLoading(false)
  }

  const profit = stats.income - stats.expense

  const now = new Date()
  const y = now.getFullYear()
  const m = now.getMonth()
  const deadlines = [
    { date: new Date(y, m, 15), label: 'Уплата налога с оборота (УСН)' },
    { date: new Date(y, m, 20), label: 'Отчёт по зарплатным налогам' },
    { date: new Date(y, m, 25), label: 'Квартальный отчёт по НДС' },
    { date: new Date(y, m + 1, 1), label: 'Уплата социального налога' },
    { date: new Date(y, m + 1, 10), label: 'Уплата ИНПС за сотрудников' },
  ].filter(d => d.date >= now).slice(0, 3)

  const quickActions = [
    { icon: FileText, label: 'Создать счёт', tab: 'documents' },
    { icon: Calculator, label: 'Рассчитать налог', tab: 'tax' },
    { icon: MessageSquare, label: 'Спросить ИИ', tab: 'chat' },
    { icon: Users, label: 'Сотрудники', tab: 'employees' },
  ]

  if (loading) {
    return (
      <div style={{ padding: '24px 28px' }}>
        <div className="page-header">
          <h1 className="page-title"><Zap /> Дашборд</h1>
          <p className="page-subtitle">Загрузка данных...</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="skeleton" style={{ height: 120, borderRadius: 'var(--radius-lg)' }} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header">
        <h1 className="page-title"><Zap /> Дашборд</h1>
        <p className="page-subtitle">Общая картина вашего бизнеса</p>
      </div>

      {/* Stat widgets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Доходы', val: stats.income, icon: TrendingUp, color: 'var(--green)', cls: 'stat-green', unit: 'сум' },
          { label: 'Расходы', val: stats.expense, icon: TrendingDown, color: 'var(--red)', cls: 'stat-red', unit: 'сум' },
          { label: 'Прибыль', val: profit, icon: Wallet, color: profit >= 0 ? 'var(--yellow)' : 'var(--red)', cls: profit >= 0 ? 'stat-yellow' : 'stat-red', unit: 'сум' },
          { label: 'Сотрудники', val: stats.employees, icon: Users, color: 'var(--accent)', cls: 'stat-blue', unit: 'чел.' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.cls} fade-up`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</span>
              <s.icon size={18} style={{ color: s.color, opacity: 0.7 }} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color }}>{fmt(s.val)}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{s.unit}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Mini chart */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-bright)' }}>Доходы vs Расходы</h3>
            <div style={{ display: 'flex', gap: 12 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--green)', display: 'inline-block' }} /> Доходы
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
                <span style={{ width: 8, height: 8, borderRadius: 2, background: 'var(--red)', display: 'inline-block' }} /> Расходы
              </span>
            </div>
          </div>
          <MiniBarChart data={weekData} />
          <button className="btn btn-ghost btn-sm" onClick={() => setTab?.('income')} style={{ width: '100%', marginTop: 12 }}>
            Подробнее <ArrowRight size={14} />
          </button>
        </div>

        {/* Upcoming deadlines */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-bright)' }}>Ближайшие дедлайны</h3>
            <CalendarDays size={16} style={{ color: 'var(--muted)' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {deadlines.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>Нет ближайших дедлайнов</p>
            ) : deadlines.map((d, i) => {
              const diff = Math.ceil((d.date - now) / (1000 * 60 * 60 * 24))
              const urgent = diff <= 5
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '10px 12px', borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                }}>
                  <Clock size={16} style={{ color: urgent ? 'var(--yellow)' : 'var(--muted)', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{d.label}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      {d.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })}
                    </div>
                  </div>
                  <span className={`badge ${urgent ? 'badge-yellow' : 'badge-green'}`}>
                    {diff} дн.
                  </span>
                </div>
              )
            })}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => setTab?.('calendar')} style={{ width: '100%', marginTop: 12 }}>
            Все дедлайны <ArrowRight size={14} />
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Recent documents */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-bright)' }}>Последние документы</h3>
            <FileText size={16} style={{ color: 'var(--muted)' }} />
          </div>
          {recentDocs.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>Нет документов</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {recentDocs.map(d => (
                <div key={d.id} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-elevated)',
                }}>
                  <FileText size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>{d.type} · {d.date}</div>
                  </div>
                  {d.amount > 0 && (
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)' }}>{fmt(d.amount)}</span>
                  )}
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => setTab?.('documents')} style={{ width: '100%', marginTop: 12 }}>
            Все документы <ArrowRight size={14} />
          </button>
        </div>

        {/* Quick actions */}
        <div className="card" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-bright)', marginBottom: 16 }}>Быстрые действия</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {quickActions.map(a => (
              <button key={a.label} onClick={() => setTab?.(a.tab)} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '14px 16px', background: 'var(--bg-elevated)',
                border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                cursor: 'pointer', color: 'var(--text)', fontFamily: 'inherit',
                fontSize: 13, fontWeight: 600, transition: 'var(--transition)',
                textAlign: 'left',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-glow)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-elevated)' }}
              >
                <a.icon size={18} style={{ color: 'var(--accent)' }} />
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
