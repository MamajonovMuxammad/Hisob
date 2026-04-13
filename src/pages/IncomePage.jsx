import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import {
  Wallet, TrendingUp, TrendingDown, Plus, Trash2, ArrowUpCircle,
  ArrowDownCircle, Banknote, Filter,
} from 'lucide-react'

const CATS_INCOME  = ['Оплата от клиента', 'Предоплата', 'Возврат', 'Прочее']
const CATS_EXPENSE = ['Зарплата', 'Аренда', 'Налоги', 'Материалы', 'Реклама', 'Прочее']
const fmt = n => Number(n || 0).toLocaleString('ru-RU')

const thisMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}
const prevMonthStr = () => {
  const d = new Date()
  d.setMonth(d.getMonth() - 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function AddModal({ onClose, onAdded, docs }) {
  const toast = useToast()
  const [form, setForm] = useState({
    type: 'income', amount: '', category: 'Оплата от клиента',
    description: '', date: new Date().toISOString().slice(0, 10), linked_doc: '',
  })
  const [loading, setLoading] = useState(false)
  const cats = form.type === 'income' ? CATS_INCOME : CATS_EXPENSE

  const save = async () => {
    if (!form.amount) return
    setLoading(true)
    const payload = { type: form.type, amount: parseFloat(form.amount), category: form.category, description: form.description, date: form.date }
    if (form.linked_doc) payload.description = `[${form.linked_doc}] ${form.description}`
    const { error } = await supabase.from('transactions').insert(payload)
    setLoading(false)
    if (!error) { toast('Запись сохранена'); onAdded(); onClose() }
    else toast('Ошибка сохранения', 'error')
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-up">
        <div className="modal-header">
          <span className="modal-title">Добавить запись</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="toggle-group" style={{ marginBottom: 18 }}>
          {[['income', 'Доход', ArrowUpCircle], ['expense', 'Расход', ArrowDownCircle]].map(([v, l, Icon]) => (
            <button key={v}
              className={`toggle-btn${form.type === v ? ' active' : ''}`}
              onClick={() => setForm(f => ({ ...f, type: v, category: v === 'income' ? CATS_INCOME[0] : CATS_EXPENSE[0] }))}
            ><Icon size={14} /> {l}</button>
          ))}
        </div>
        {[
          { label: 'Сумма (сум)', key: 'amount', type: 'number', ph: '1 000 000' },
          { label: 'Описание', key: 'description', type: 'text', ph: 'Краткое описание' },
          { label: 'Дата', key: 'date', type: 'date' },
        ].map(f => (
          <div key={f.key} className="form-group">
            <label className="label">{f.label}</label>
            <input className="input" type={f.type} placeholder={f.ph} value={form[f.key]} onChange={e => setForm(fm => ({ ...fm, [f.key]: e.target.value }))} />
          </div>
        ))}
        <div className="form-group">
          <label className="label">Категория</label>
          <select className="input" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
            {cats.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
        {form.type === 'income' && docs.length > 0 && (
          <div className="form-group">
            <label className="label">Привязать к документу (необязательно)</label>
            <select className="input" value={form.linked_doc} onChange={e => setForm(f => ({ ...f, linked_doc: e.target.value }))}>
              <option value="">— Без привязки —</option>
              {docs.map(d => <option key={d.id} value={d.name}>{d.type}: {d.name}</option>)}
            </select>
          </div>
        )}
        <button className="btn btn-primary" onClick={save} disabled={loading} style={{ width: '100%', padding: 12 }}>
          {loading ? 'Сохранение...' : 'Сохранить'}
        </button>
      </div>
    </div>
  )
}

function DeltaBadge({ curr, prev }) {
  if (!prev) return null
  const delta = prev === 0 ? 0 : ((curr - prev) / prev * 100)
  const up = delta >= 0
  return (
    <span className={`badge ${up ? 'badge-green' : 'badge-red'}`} style={{ marginLeft: 8 }}>
      {up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
      {Math.abs(delta).toFixed(0)}%
    </span>
  )
}

function SVGBarChart({ data, height = 120 }) {
  const max = Math.max(...data.flatMap(w => [w.inc, w.exp]), 1)
  const chartW = 300
  const barGroupW = chartW / data.length
  const barW = barGroupW * 0.3
  const [hover, setHover] = useState(null)

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${chartW} ${height + 20}`} style={{ width: '100%', height: height + 20 }}>
        {[0.25, 0.5, 0.75, 1].map(f => (
          <line key={f} x1={0} y1={height - f * height + 5} x2={chartW} y2={height - f * height + 5}
            stroke="var(--border)" strokeWidth={0.5} strokeDasharray="4" />
        ))}
        {data.map((w, i) => {
          const x = i * barGroupW + barGroupW * 0.15
          const incH = (w.inc / max) * (height - 10)
          const expH = (w.exp / max) * (height - 10)
          const weekStart = i * 7 + 1
          const weekEnd = Math.min(weekStart + 6, 31)
          const isHovered = hover === i
          return (
            <g key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect x={x} y={height - incH} width={barW} height={incH} rx={3}
                fill="var(--green)" opacity={isHovered ? 1 : 0.75} style={{ transition: 'all .2s' }} />
              <rect x={x + barW + 4} y={height - expH} width={barW} height={expH} rx={3}
                fill="var(--red)" opacity={isHovered ? 0.9 : 0.55} style={{ transition: 'all .2s' }} />
              <text x={x + barW + 2} y={height + 14} fill="var(--muted-dark)" fontSize="9" textAnchor="middle">
                {weekStart}-{weekEnd}
              </text>
            </g>
          )
        })}
      </svg>
      {hover !== null && (
        <div style={{
          position: 'absolute', top: 4, right: 4,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)', padding: '6px 10px', fontSize: 11,
          boxShadow: 'var(--shadow-sm)', pointerEvents: 'none',
        }}>
          <div style={{ color: 'var(--green)', fontWeight: 600 }}>Доход: {fmt(data[hover].inc)}</div>
          <div style={{ color: 'var(--red)', fontWeight: 600 }}>Расход: {fmt(data[hover].exp)}</div>
        </div>
      )}
    </div>
  )
}

export default function IncomePage() {
  const toast = useToast()
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all')
  const [monthFilter, setMonthFilter] = useState(thisMonth())
  const [docs, setDocs] = useState([])

  const fetchAll = async () => {
    setLoading(true)
    const [{ data: txns }, { data: documents }] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }).limit(200),
      supabase.from('documents').select('id, name, type').order('created_at', { ascending: false }).limit(50),
    ])
    setRecords(txns || [])
    setDocs(documents || [])
    setLoading(false)
  }

  useEffect(() => { fetchAll() }, [])

  const deleteRecord = async (id) => {
    if (!confirm('Удалить запись?')) return
    await supabase.from('transactions').delete().eq('id', id)
    toast('Запись удалена')
    fetchAll()
  }

  const cur = records.filter(r => r.date?.startsWith(monthFilter))
  const prev = records.filter(r => r.date?.startsWith(prevMonthStr()))

  const curIncome  = cur.filter(r => r.type === 'income').reduce((s, r) => s + Number(r.amount), 0)
  const curExpense = cur.filter(r => r.type === 'expense').reduce((s, r) => s + Number(r.amount), 0)
  const curProfit  = curIncome - curExpense

  const prevIncome  = prev.filter(r => r.type === 'income').reduce((s, r) => s + Number(r.amount), 0)
  const prevExpense = prev.filter(r => r.type === 'expense').reduce((s, r) => s + Number(r.amount), 0)
  const prevProfit  = prevIncome - prevExpense

  const getWeek = d => Math.min(4, Math.ceil(new Date(d).getDate() / 7))
  const wData = [1, 2, 3, 4].map(w => ({
    inc: cur.filter(r => r.type === 'income' && getWeek(r.date) === w).reduce((s, r) => s + Number(r.amount), 0),
    exp: cur.filter(r => r.type === 'expense' && getWeek(r.date) === w).reduce((s, r) => s + Number(r.amount), 0),
  }))

  const months = [...new Set(records.map(r => r.date?.slice(0, 7)))].filter(Boolean).sort().reverse()
  const base = records.filter(r => r.date?.startsWith(monthFilter))
  const filtered = filter === 'all' ? base : base.filter(r => r.type === filter)

  const labelMonth = (m) => {
    if (!m) return ''
    const [y, mo] = m.split('-')
    return new Date(y, mo - 1).toLocaleString('ru-RU', { month: 'long', year: 'numeric' })
  }

  return (
    <div style={{ padding: '24px 28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title"><Wallet /> Доходы и расходы</h1>
          <p className="page-subtitle">Финансовый учёт — {labelMonth(monthFilter)}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={16} /> Добавить</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Доходы', val: curIncome, prev: prevIncome, cls: 'stat-green', color: 'var(--green)', icon: TrendingUp },
          { label: 'Расходы', val: curExpense, prev: prevExpense, cls: 'stat-red', color: 'var(--red)', icon: TrendingDown },
          { label: 'Прибыль', val: curProfit, prev: prevProfit, cls: curProfit >= 0 ? 'stat-yellow' : 'stat-red', color: curProfit >= 0 ? 'var(--yellow)' : 'var(--red)', icon: Banknote },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.cls} fade-up`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase' }}>{s.label}</span>
              <s.icon size={16} style={{ color: s.color, opacity: 0.6 }} />
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: s.color }}>{fmt(s.val)}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4, display: 'flex', alignItems: 'center' }}>
              сум <DeltaBadge curr={s.val} prev={s.prev} />
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '18px 22px', marginBottom: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-bright)' }}>Доходы vs Расходы по неделям</p>
          <div style={{ display: 'flex', gap: 12 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
              <span style={{ width: 8, height: 8, background: 'var(--green)', borderRadius: 2, display: 'inline-block' }} /> Доходы
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
              <span style={{ width: 8, height: 8, background: 'var(--red)', borderRadius: 2, display: 'inline-block' }} /> Расходы
            </span>
          </div>
        </div>
        <SVGBarChart data={wData} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <select className="input" style={{ height: 34, padding: '0 10px', width: 'auto', fontSize: 13 }}
          value={monthFilter} onChange={e => setMonthFilter(e.target.value)}>
          {months.map(m => <option key={m} value={m}>{labelMonth(m)}</option>)}
        </select>
        {[['all', 'Все', Filter], ['income', 'Доходы', TrendingUp], ['expense', 'Расходы', TrendingDown]].map(([v, l, Icon]) => (
          <button key={v} className={`btn${filter === v ? ' btn-primary' : ' btn-ghost'} btn-sm`} onClick={() => setFilter(v)}>
            <Icon size={13} /> {l}
          </button>
        ))}
      </div>

      <div className="card table-wrap">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Загрузка...</div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Wallet size={48} />
            <h3>Записей нет</h3>
            <p>Добавьте первую транзакцию</p>
          </div>
        ) : (
          <table>
            <thead>
              <tr><th>Тип</th><th>Категория</th><th>Описание</th><th>Дата</th><th>Сумма</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id}>
                  <td><span className={`badge ${r.type === 'income' ? 'badge-green' : 'badge-red'}`}>{r.type === 'income' ? 'Доход' : 'Расход'}</span></td>
                  <td style={{ color: 'var(--muted)', fontSize: 13 }}>{r.category}</td>
                  <td style={{ color: 'var(--text)', maxWidth: 220 }}>{r.description}</td>
                  <td style={{ color: 'var(--muted)', fontSize: 13 }}>{r.date}</td>
                  <td style={{ color: r.type === 'income' ? 'var(--green)' : 'var(--red)', fontWeight: 700 }}>
                    {r.type === 'income' ? '+' : '−'}{fmt(r.amount)}
                  </td>
                  <td><button className="btn-icon" onClick={() => deleteRecord(r.id)} style={{ color: 'var(--red)' }}><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && <AddModal onClose={() => setShowModal(false)} onAdded={fetchAll} docs={docs} />}
    </div>
  )
}
