import { useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import {
  CalendarDays, ChevronLeft, ChevronRight, Clock, AlertTriangle,
  CheckCircle, MessageSquare, Landmark, FileText, Plus, Trash2,
  Edit3, X, Bell, Flag, Save,
} from 'lucide-react'

const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const CATEGORIES = [
  { value: 'tax', label: 'Налог / Уплата', color: 'var(--red)', icon: Landmark },
  { value: 'report', label: 'Отчётность', color: 'var(--accent)', icon: FileText },
  { value: 'salary', label: 'Зарплата', color: 'var(--green)', icon: Flag },
  { value: 'custom', label: 'Прочее', color: 'var(--purple)', icon: Bell },
]

const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.value, c]))

function generatePresetDeadlines(year, month) {
  return [
    { date: `${year}-${String(month + 1).padStart(2, '0')}-15`, title: 'Уплата налога с оборота (УСН)', category: 'tax', is_preset: true, q: 'Как оплатить налог с оборота (УСН)? Куда платить и какие реквизиты?' },
    { date: `${year}-${String(month + 1).padStart(2, '0')}-20`, title: 'Отчёт по зарплатным налогам', category: 'report', is_preset: true, q: 'Как сдать отчёт по зарплатным налогам НДФЛ/ИНПС в налоговую?' },
    { date: `${year}-${String(month + 1).padStart(2, '0')}-25`, title: 'Квартальный отчёт по НДС', category: 'report', is_preset: true, q: 'Как сдать квартальный отчёт по НДС через my.soliq.uz?' },
  ]
}

function getStatus(dateStr) {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const d = new Date(dateStr + 'T00:00:00')
  const diff = (d - now) / (1000 * 60 * 60 * 24)
  if (diff < 0) return { color: 'var(--red)', label: 'Просрочено', icon: AlertTriangle, urgency: 3 }
  if (diff <= 3) return { color: 'var(--red)', label: `${Math.ceil(diff)} дн.`, icon: AlertTriangle, urgency: 2 }
  if (diff <= 7) return { color: 'var(--yellow)', label: `${Math.ceil(diff)} дн.`, icon: Clock, urgency: 1 }
  return { color: 'var(--green)', label: `${Math.ceil(diff)} дн.`, icon: CheckCircle, urgency: 0 }
}

function DeadlineModal({ initial, onSave, onClose }) {
  const [form, setForm] = useState({
    title: initial?.title || '',
    date: initial?.date || new Date().toISOString().slice(0, 10),
    category: initial?.category || 'custom',
    description: initial?.description || '',
  })
  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const handleSave = () => {
    if (!form.title.trim()) return
    onSave({ ...initial, ...form })
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-up" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <span className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {initial?.id ? <Edit3 size={18} /> : <Plus size={18} />}
            {initial?.id ? 'Редактировать дедлайн' : 'Новый дедлайн'}
          </span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Название</label>
            <input className="input" placeholder="Например: Оплатить налог" value={form.title}
              onChange={e => f('title', e.target.value)} autoFocus />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="label">Дата</label>
              <input className="input" type="date" value={form.date} onChange={e => f('date', e.target.value)} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="label">Категория</label>
              <select className="input" value={form.category} onChange={e => f('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Описание (необязательно)</label>
            <textarea className="input" placeholder="Детали, сумма, ссылки..." value={form.description}
              onChange={e => f('description', e.target.value)} rows={3}
              style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }} />
          </div>
        </div>
        <div style={{ padding: '12px 24px 20px', display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-ghost" onClick={onClose}>Отмена</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={!form.title.trim()}>
            <Save size={14} /> {initial?.id ? 'Сохранить' : 'Добавить'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function CalendarPage({ onNavigate }) {
  const toast = useToast()
  const now = new Date()
  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selectedDate, setSelectedDate] = useState(null)
  const [userDeadlines, setUserDeadlines] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [showPresets, setShowPresets] = useState(true)

  const fetchDeadlines = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('deadlines').select('*').order('date', { ascending: true })
    setUserDeadlines(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchDeadlines() }, [fetchDeadlines])

  const presetDeadlines = useMemo(() => {
    if (!showPresets) return []
    return generatePresetDeadlines(viewYear, viewMonth)
  }, [viewYear, viewMonth, showPresets])

  const allDeadlines = useMemo(() => {
    const ud = userDeadlines.map(d => ({ ...d, is_preset: false }))
    const combined = [...ud, ...presetDeadlines.filter(p => {
      return !ud.some(u => u.title === p.title && u.date === p.date)
    })]
    return combined.sort((a, b) => a.date.localeCompare(b.date))
  }, [userDeadlines, presetDeadlines])

  const deadlineMap = useMemo(() => {
    const m = {}
    allDeadlines.forEach(d => {
      if (!m[d.date]) m[d.date] = []
      m[d.date].push(d)
    })
    return m
  }, [allDeadlines])

  const monthDeadlines = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`
    return allDeadlines.filter(d => d.date.startsWith(prefix))
  }, [allDeadlines, viewYear, viewMonth])

  const upcomingDeadlines = useMemo(() => {
    const todayStr = now.toISOString().slice(0, 10)
    return allDeadlines
      .filter(d => d.date >= todayStr)
      .slice(0, 8)
  }, [allDeadlines])

  const saveDeadline = async (dl) => {
    if (dl.id) {
      const { error } = await supabase.from('deadlines').update({
        title: dl.title, date: dl.date, category: dl.category, description: dl.description,
      }).eq('id', dl.id)
      if (error) { toast('Ошибка сохранения', 'error'); return }
      toast('Дедлайн обновлён')
    } else {
      const { error } = await supabase.from('deadlines').insert({
        title: dl.title, date: dl.date, category: dl.category, description: dl.description || '',
      })
      if (error) { toast('Ошибка добавления', 'error'); return }
      toast('Дедлайн добавлен')
    }
    setModal(null)
    fetchDeadlines()
  }

  const deleteDeadline = async (id) => {
    if (!confirm('Удалить дедлайн?')) return
    await supabase.from('deadlines').delete().eq('id', id)
    toast('Дедлайн удалён')
    fetchDeadlines()
  }

  const toggleComplete = async (dl) => {
    const newCat = dl.category === 'done' ? 'custom' : 'done'
    await supabase.from('deadlines').update({ category: newCat }).eq('id', dl.id)
    fetchDeadlines()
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

  const todayDate = now.getDate()
  const isToday = (d) => d && viewYear === now.getFullYear() && viewMonth === now.getMonth() && d === todayDate

  const getDateKey = (d) => {
    if (!d) return null
    return `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  }

  const selectedDateKey = selectedDate ? getDateKey(selectedDate) : null
  const selectedDeadlines = selectedDateKey ? (deadlineMap[selectedDateKey] || []) : []

  const handleAddForDate = (dateKey) => {
    setModal({ date: dateKey || new Date().toISOString().slice(0, 10) })
  }

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="page-title"><CalendarDays /> Календарь дедлайнов</h1>
          <p className="page-subtitle">Ваши дедлайны и сроки сдачи отчётности</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowPresets(!showPresets)}
            style={{ fontSize: 12, opacity: showPresets ? 1 : 0.5 }}>
            <Landmark size={13} /> {showPresets ? 'Скрыть налоговые' : 'Показать налоговые'}
          </button>
          <button className="btn btn-primary" onClick={() => setModal({})}>
            <Plus size={16} /> Добавить дедлайн
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24 }}>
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
              const dayDeadlines = dateKey ? (deadlineMap[dateKey] || []) : []
              const today = isToday(d)
              const selected = d === selectedDate
              const hasUrgent = dayDeadlines.some(dl => {
                const st = getStatus(dl.date)
                return st.urgency >= 2
              })
              const hasSoon = !hasUrgent && dayDeadlines.some(dl => {
                const st = getStatus(dl.date)
                return st.urgency === 1
              })

              return (
                <div
                  key={i}
                  onClick={() => d && setSelectedDate(d === selectedDate ? null : d)}
                  style={{
                    position: 'relative', textAlign: 'center',
                    padding: '10px 4px', borderRadius: 'var(--radius-sm)',
                    cursor: d ? 'pointer' : 'default',
                    background: selected ? 'var(--accent-glow)' : today ? 'var(--bg-elevated)' : 'transparent',
                    border: selected ? '1px solid var(--accent)' :
                      hasUrgent ? '1px solid var(--red)' :
                      hasSoon ? '1px solid var(--yellow)' :
                      today ? '1px solid var(--border)' : '1px solid transparent',
                    color: d ? (today ? 'var(--accent)' : 'var(--text)') : 'transparent',
                    fontWeight: today ? 700 : 500,
                    fontSize: 14,
                    transition: 'all .15s',
                    minHeight: 48,
                  }}
                >
                  {d || ''}
                  {dayDeadlines.length > 0 && (
                    <div style={{
                      position: 'absolute', bottom: 3, left: '50%', transform: 'translateX(-50%)',
                      display: 'flex', gap: 2,
                    }}>
                      {dayDeadlines.slice(0, 4).map((dl, j) => {
                        const cat = CAT_MAP[dl.category] || CAT_MAP.custom
                        return <span key={j} style={{
                          width: 6, height: 6, borderRadius: '50%',
                          background: dl.category === 'done' ? 'var(--muted-dark)' : cat.color,
                          display: 'inline-block',
                        }} />
                      })}
                      {dayDeadlines.length > 4 && (
                        <span style={{ fontSize: 8, color: 'var(--muted)', lineHeight: 1 }}>+{dayDeadlines.length - 4}</span>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div style={{ display: 'flex', gap: 16, marginTop: 16, flexWrap: 'wrap' }}>
            {CATEGORIES.map(c => (
              <div key={c.value} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 12, color: 'var(--muted)' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: c.color, display: 'inline-block' }} />
                {c.label}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {selectedDate ? (
            <div className="card fade-up" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-bright)' }}>
                  {selectedDate} {MONTH_NAMES[viewMonth]} {viewYear}
                </h4>
                <button className="btn btn-ghost btn-sm" onClick={() => handleAddForDate(selectedDateKey)}>
                  <Plus size={13} /> Добавить
                </button>
              </div>
              {selectedDeadlines.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {selectedDeadlines.map((d, i) => {
                    const st = getStatus(d.date)
                    const cat = CAT_MAP[d.category] || CAT_MAP.custom
                    const CatIcon = cat.icon
                    return (
                      <div key={d.id || i} style={{
                        padding: '12px 14px', borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                        borderLeft: `3px solid ${d.category === 'done' ? 'var(--muted-dark)' : cat.color}`,
                      }}>
                        <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 6, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CatIcon size={14} style={{ color: cat.color }} />
                          {d.title}
                        </div>
                        {d.description && (
                          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8, lineHeight: 1.5 }}>
                            {d.description}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
                          <span className={`badge ${st.color.includes('red') ? 'badge-red' : st.color.includes('yellow') ? 'badge-yellow' : 'badge-green'}`}>
                            <st.icon size={11} /> {st.label}
                          </span>
                          <span className="badge" style={{ background: `${cat.color}22`, color: cat.color }}>
                            {cat.label}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {d.is_preset && d.q && (
                            <button className="btn btn-ghost btn-sm" style={{ flex: 1 }}
                              onClick={() => onNavigate?.(d.q)}>
                              <MessageSquare size={12} /> Спросить ИИ
                            </button>
                          )}
                          {!d.is_preset && d.id && (
                            <>
                              <button className="btn btn-ghost btn-sm" style={{ flex: 1 }}
                                onClick={() => toggleComplete(d)}>
                                <CheckCircle size={12} /> {d.category === 'done' ? 'Вернуть' : 'Готово'}
                              </button>
                              <button className="btn btn-ghost btn-sm" onClick={() => setModal(d)}>
                                <Edit3 size={12} />
                              </button>
                              <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }}
                                onClick={() => deleteDeadline(d.id)}>
                                <Trash2 size={12} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <CalendarDays size={32} style={{ color: 'var(--muted-dark)', marginBottom: 8 }} />
                  <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 10 }}>Нет дедлайнов на эту дату</p>
                  <button className="btn btn-ghost btn-sm" onClick={() => handleAddForDate(selectedDateKey)}>
                    <Plus size={13} /> Добавить дедлайн
                  </button>
                </div>
              )}
            </div>
          ) : null}

          <div className="card" style={{ padding: 20 }}>
            <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--text-bright)', textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={14} /> Ближайшие дедлайны
            </h4>
            {loading ? (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--muted)' }}>Загрузка...</div>
            ) : upcomingDeadlines.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0' }}>
                <CheckCircle size={32} style={{ color: 'var(--green)', marginBottom: 8 }} />
                <p style={{ color: 'var(--muted)', fontSize: 13 }}>Нет предстоящих дедлайнов</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {upcomingDeadlines.map((d, i) => {
                  const st = getStatus(d.date)
                  const cat = CAT_MAP[d.category] || CAT_MAP.custom
                  const CatIcon = cat.icon
                  const dateObj = new Date(d.date + 'T00:00:00')
                  const dateStr = dateObj.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
                  return (
                    <div key={d.id || `p${i}`} className="fade-up" style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                      background: st.urgency >= 2 ? 'rgba(248,113,113,0.06)' : st.urgency === 1 ? 'rgba(251,191,36,0.06)' : 'var(--bg-elevated)',
                      border: `1px solid ${st.urgency >= 2 ? 'rgba(248,113,113,0.2)' : st.urgency === 1 ? 'rgba(251,191,36,0.2)' : 'var(--border)'}`,
                      animationDelay: `${i * 0.03}s`,
                    }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 'var(--radius-sm)',
                        background: `${cat.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>
                        <CatIcon size={15} style={{ color: cat.color }} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.title}</div>
                        <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', gap: 8, alignItems: 'center', marginTop: 2 }}>
                          <span>{dateStr}</span>
                          <span style={{ color: st.color, fontWeight: 600 }}>{st.label}</span>
                        </div>
                      </div>
                      {d.is_preset && d.q ? (
                        <button className="btn-icon" style={{ padding: '4px 6px' }} onClick={() => onNavigate?.(d.q)}>
                          <MessageSquare size={12} />
                        </button>
                      ) : d.id ? (
                        <button className="btn-icon" style={{ padding: '4px 6px' }} onClick={() => setModal(d)}>
                          <Edit3 size={12} />
                        </button>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {monthDeadlines.length > 0 && (
            <div className="card" style={{ padding: 20 }}>
              <h4 style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: 'var(--text-bright)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Всего в {MONTH_NAMES[viewMonth].toLowerCase()}: {monthDeadlines.length}
              </h4>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {CATEGORIES.map(c => {
                  const count = monthDeadlines.filter(d => d.category === c.value).length
                  if (!count) return null
                  return (
                    <div key={c.value} style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '6px 12px', borderRadius: 20,
                      background: `${c.color}12`, border: `1px solid ${c.color}30`,
                      fontSize: 12, color: c.color, fontWeight: 600,
                    }}>
                      <c.icon size={12} /> {count}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <DeadlineModal
          initial={modal}
          onSave={saveDeadline}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  )
}
