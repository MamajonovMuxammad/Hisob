import { useState, useMemo } from 'react'
import {
  CalendarDays, ChevronLeft, ChevronRight, Clock, AlertTriangle,
  CheckCircle, MessageSquare, Landmark, FileText,
} from 'lucide-react'

const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

function generateDeadlines(year, month) {
  return [
    { date: new Date(year, month, 15), label: 'Уплата налога с оборота (УСН)', type: 'tax', q: 'Как оплатить налог с оборота (УСН)? Куда платить и какие реквизиты?' },
    { date: new Date(year, month, 20), label: 'Отчёт по зарплатным налогам', type: 'report', q: 'Как сдать отчёт по зарплатным налогам НДФЛ/ИНПС в налоговую?' },
    { date: new Date(year, month, 25), label: 'Квартальный отчёт по НДС', type: 'report', q: 'Как сдать квартальный отчёт по НДС через my.soliq.uz?' },
    { date: new Date(year, month + 1, 1), label: 'Уплата социального налога', type: 'tax', q: 'Как оплатить социальный налог за сотрудников?' },
    { date: new Date(year, month + 1, 10), label: 'Уплата ИНПС за сотрудников', type: 'tax', q: 'Как оплатить ИНПС за сотрудников? Ставки и сроки.' },
    { date: new Date(year, month + 1, 15), label: 'Уплата налога с оборота', type: 'tax', q: 'Как оплатить налог с оборота (УСН)?' },
    { date: new Date(year, month + 1, 20), label: 'Сдача отчёта по НДФЛ', type: 'report', q: 'Как сдать отчёт по НДФЛ через my.soliq.uz?' },
    { date: new Date(year, month + 1, 25), label: 'Ежемесячная статотчётность', type: 'report', q: 'Какие статистические отчёты нужно сдавать ежемесячно?' },
  ]
}

export default function CalendarPage({ onNavigate }) {
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState(null)

  const deadlines = useMemo(() => generateDeadlines(viewYear, viewMonth), [viewYear, viewMonth])

  const deadlineMap = useMemo(() => {
    const m = {}
    deadlines.forEach(d => {
      const key = d.date.toISOString().slice(0, 10)
      if (!m[key]) m[key] = []
      m[key].push(d)
    })
    return m
  }, [deadlines])

  const getStatus = (date) => {
    const diff = (date - now) / (1000 * 60 * 60 * 24)
    if (diff < 0) return { color: 'var(--red)', label: 'Просрочено', icon: AlertTriangle }
    if (diff <= 5) return { color: 'var(--yellow)', label: `${Math.ceil(diff)} дн.`, icon: Clock }
    return { color: 'var(--green)', label: `${Math.ceil(diff)} дн.`, icon: CheckCircle }
  }

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1) }
    else setViewMonth(m => m - 1)
    setSelectedDate(null)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1) }
    else setViewMonth(m => m + 1)
    setSelectedDate(null)
  }

  const firstDay = new Date(viewYear, viewMonth, 1)
  let startDow = firstDay.getDay() - 1
  if (startDow < 0) startDow = 6
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const cells = []
  for (let i = 0; i < startDow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const isToday = (d) => d && viewYear === now.getFullYear() && viewMonth === now.getMonth() && d === now.getDate()

  const getDateKey = (d) => {
    if (!d) return null
    const dt = new Date(viewYear, viewMonth, d)
    return dt.toISOString().slice(0, 10)
  }

  const selectedDeadlines = selectedDate ? (deadlineMap[getDateKey(selectedDate)] || []) : []

  const allDeadlinesSorted = [...deadlines].sort((a, b) => a.date - b.date)

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header">
        <h1 className="page-title"><CalendarDays /> Календарь отчётности</h1>
        <p className="page-subtitle">Налоговые дедлайны и сроки сдачи отчётности</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24 }}>
        {/* Calendar grid */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <button className="btn-icon" onClick={prevMonth}><ChevronLeft size={18} /></button>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-bright)' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h3>
            <button className="btn-icon" onClick={nextMonth}><ChevronRight size={18} /></button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
            {WEEKDAYS.map(w => (
              <div key={w} style={{
                textAlign: 'center', fontSize: 11, fontWeight: 700,
                color: 'var(--muted-dark)', padding: '8px 0', textTransform: 'uppercase',
              }}>{w}</div>
            ))}
            {cells.map((d, i) => {
              const dateKey = getDateKey(d)
              const hasDeadlines = dateKey && deadlineMap[dateKey]
              const today = isToday(d)
              const selected = d === selectedDate
              return (
                <div
                  key={i}
                  onClick={() => d && setSelectedDate(d === selectedDate ? null : d)}
                  style={{
                    position: 'relative', textAlign: 'center',
                    padding: '10px 4px', borderRadius: 'var(--radius-sm)',
                    cursor: d ? 'pointer' : 'default',
                    background: selected ? 'var(--accent-glow)' : today ? 'var(--bg-elevated)' : 'transparent',
                    border: selected ? '1px solid var(--accent)' : today ? '1px solid var(--border)' : '1px solid transparent',
                    color: d ? (today ? 'var(--accent)' : 'var(--text)') : 'transparent',
                    fontWeight: today ? 700 : 500,
                    fontSize: 14,
                    transition: 'all .15s',
                  }}
                >
                  {d || ''}
                  {hasDeadlines && (
                    <div style={{
                      position: 'absolute', bottom: 3, left: '50%', transform: 'translateX(-50%)',
                      display: 'flex', gap: 2,
                    }}>
                      {deadlineMap[dateKey].map((dl, j) => {
                        const st = getStatus(dl.date)
                        return <span key={j} style={{
                          width: 5, height: 5, borderRadius: '50%',
                          background: st.color, display: 'inline-block',
                        }} />
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
            {[
              { color: 'var(--red)', label: 'Просрочено' },
              { color: 'var(--yellow)', label: 'Скоро (< 5 дн.)' },
              { color: 'var(--green)', label: 'Есть время' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: 'var(--muted)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: l.color, display: 'inline-block' }} />
                {l.label}
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar: details or list */}
        <div>
          {selectedDate && selectedDeadlines.length > 0 ? (
            <div className="card fade-up" style={{ padding: 20, marginBottom: 16 }}>
              <h4 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, color: 'var(--text-bright)' }}>
                {selectedDate} {MONTH_NAMES[viewMonth]}
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {selectedDeadlines.map((d, i) => {
                  const st = getStatus(d.date)
                  return (
                    <div key={i} style={{
                      padding: '12px 14px', borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                    }}>
                      <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6, color: 'var(--text)' }}>{d.label}</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className={`badge ${d.type === 'tax' ? 'badge-red' : 'badge-blue'}`}>
                          {d.type === 'tax' ? <><Landmark size={11} /> Уплата</> : <><FileText size={11} /> Отчёт</>}
                        </span>
                        <span className={`badge ${st.color.includes('red') ? 'badge-red' : st.color.includes('yellow') ? 'badge-yellow' : 'badge-green'}`}>
                          <st.icon size={11} /> {st.label}
                        </span>
                      </div>
                      <button className="btn btn-ghost btn-sm" style={{ width: '100%', marginTop: 10 }}
                        onClick={() => onNavigate?.(d.q)}>
                        <MessageSquare size={13} /> Спросить ИИ
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : selectedDate ? (
            <div className="card" style={{ padding: 20, marginBottom: 16 }}>
              <p style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center' }}>
                Нет дедлайнов на {selectedDate} {MONTH_NAMES[viewMonth]}
              </p>
            </div>
          ) : null}

          <div className="card" style={{ padding: 20 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--text-bright)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Все дедлайны
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {allDeadlinesSorted.map((d, i) => {
                const st = getStatus(d.date)
                const dateStr = d.date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
                return (
                  <div key={i} className="fade-up" style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    animationDelay: `${i * 0.03}s`,
                  }}>
                    <st.icon size={14} style={{ color: st.color, flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)' }}>{dateStr}</div>
                    </div>
                    <button className="btn-icon" style={{ padding: '4px 6px' }} onClick={() => onNavigate?.(d.q)}>
                      <MessageSquare size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
