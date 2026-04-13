import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useToast } from '../components/Toast'
import DocumentCard from '../components/DocumentCard'
import {
  Users, Plus, Trash2, FileText, ClipboardList, UserCircle,
  Briefcase, CreditCard, Calendar, Printer, Download, Copy,
  Sparkles, UserPlus,
} from 'lucide-react'

const fmt = n => Number(n || 0).toLocaleString('ru-RU')

const GRADIENTS = [
  'linear-gradient(135deg, #1e3a8a, #3b82f6)',
  'linear-gradient(135deg, #4c1d95, #7c3aed)',
  'linear-gradient(135deg, #065f46, #10b981)',
  'linear-gradient(135deg, #9a3412, #f97316)',
  'linear-gradient(135deg, #9f1239, #fb7185)',
  'linear-gradient(135deg, #1e40af, #06b6d4)',
]

function EmployeeCard({ emp, onDelete, onPayslip, idx }) {
  const initials = emp.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '??'
  const gradient = GRADIENTS[idx % GRADIENTS.length]

  return (
    <div className="card fade-up" style={{ padding: 20, animationDelay: `${idx * 0.05}s` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div style={{
            width: 46, height: 46, borderRadius: '50%',
            background: gradient,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16, fontWeight: 700, flexShrink: 0, color: '#fff',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}>{initials}</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-bright)' }}>{emp.name}</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, display: 'flex', alignItems: 'center', gap: 4 }}>
              <Briefcase size={12} /> {emp.position}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span className={`badge ${emp.type === 'staff' ? 'badge-blue' : 'badge-yellow'}`}>
            {emp.type === 'staff' ? 'Штат' : 'ГПД'}
          </span>
          <button className="btn-icon" onClick={() => onDelete(emp.id)} style={{ color: 'var(--red)' }}><Trash2 size={14} /></button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
        {[
          { l: 'ПИНФЛ', v: emp.pinfl || '—', icon: CreditCard },
          { l: 'Дата приёма', v: emp.hire_date || '—', icon: Calendar },
          { l: 'Оклад', v: fmt(emp.salary) + ' сум', icon: Briefcase },
        ].map(item => (
          <div key={item.l} style={{ background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', padding: '8px 12px' }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
              <item.icon size={10} /> {item.l}
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{item.v}</div>
          </div>
        ))}
      </div>

      <button className="btn btn-ghost" onClick={() => onPayslip(emp)} style={{ width: '100%', fontSize: 13 }}>
        <FileText size={14} /> Расчётный лист
      </button>
    </div>
  )
}

function AddModal({ onClose, onAdded }) {
  const toast = useToast()
  const [form, setForm] = useState({ name: '', pinfl: '', position: '', hire_date: '', salary: '', type: 'staff' })
  const [loading, setLoading] = useState(false)

  const save = async () => {
    if (!form.name || !form.salary) return
    setLoading(true)
    const { error } = await supabase.from('employees').insert({ ...form, salary: parseFloat(form.salary) })
    setLoading(false)
    if (!error) { toast('Сотрудник добавлен'); onAdded(); onClose() }
    else toast('Ошибка сохранения', 'error')
  }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-up">
        <div className="modal-header">
          <span className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><UserPlus size={18} /> Добавить сотрудника</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[
            { l: 'ФИО *', k: 'name', t: 'text' },
            { l: 'ПИНФЛ', k: 'pinfl', t: 'text' },
            { l: 'Должность', k: 'position', t: 'text' },
            { l: 'Дата приёма', k: 'hire_date', t: 'date' },
            { l: 'Оклад (сум) *', k: 'salary', t: 'number' },
          ].map(f => (
            <div key={f.k} className="form-group" style={{ marginBottom: 0 }}>
              <label className="label">{f.l}</label>
              <input className="input" type={f.t} value={form[f.k]} onChange={e => setForm(fm => ({ ...fm, [f.k]: e.target.value }))} />
            </div>
          ))}
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">Тип</label>
            <select className="input" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
              <option value="staff">Штатный</option>
              <option value="gpd">ГПД (договор)</option>
            </select>
          </div>
        </div>
        <button className="btn btn-primary" onClick={save} disabled={loading} style={{ width: '100%', padding: 12, marginTop: 16 }}>
          {loading ? 'Сохранение...' : <><Plus size={16} /> Добавить сотрудника</>}
        </button>
      </div>
    </div>
  )
}

function PayslipModal({ emp, onClose }) {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const month = new Date().toLocaleString('ru-RU', { month: 'long', year: 'numeric' })
    const prompt = `Составь расчётный лист за ${month} для:\nФИО: ${emp.name}\nДолжность: ${emp.position}\nОклад: ${Number(emp.salary).toLocaleString('ru-RU')} сум\nРассчитай НДФЛ 12%, ИНПС 4%, соцналог 12%, сумму на руки. Оформи как официальный расчётный лист.`
    fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', text: prompt }] }) })
      .then(r => r.json())
      .then(d => setText(d.text || d.error || 'Ошибка'))
      .catch(e => setText('Ошибка: ' + e.message))
      .finally(() => setLoading(false))
  }, [emp])

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-up" style={{ maxWidth: 620 }}>
        <div className="modal-header">
          <span className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><FileText size={18} /> Расчётный лист — {emp.name}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }} className="typing"><span /><span /><span /></div>
        ) : (
          <>
            <div id={`pdf-payslip-${emp.id}`} className="markdown-body" style={{
              background: 'var(--bg-dark)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
              padding: 20, fontSize: 13, lineHeight: 1.6, maxHeight: 400, overflowY: 'auto',
            }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => navigator.clipboard.writeText(text)}><Copy size={13} /> Скопировать</button>
              <button className="btn btn-ghost btn-sm" onClick={() => {
                const el = document.getElementById(`pdf-payslip-${emp.id}`)
                const w = window.open('', '', 'left=0,top=0,width=800,height=900')
                w.document.write(`<html><head><title>Расчётный лист - ${emp.name}</title><style>body{font-family:sans-serif;padding:40px;color:#000;line-height:1.6} table{width:100%;border-collapse:collapse;margin:20px 0} th,td{border:1px solid #333;padding:10px;text-align:left} h1,h2,h3{margin-bottom:10px}</style></head><body>${el.innerHTML}</body></html>`)
                w.document.close(); w.focus()
                w.setTimeout(() => { w.print(); w.close() }, 250)
              }}><Printer size={13} /> Печать</button>
              <button className="btn btn-ghost btn-sm" onClick={() => {
                const el = document.getElementById(`pdf-payslip-${emp.id}`)
                const clone = el.cloneNode(true)
                Object.assign(clone.style, { background: '#fff', color: '#000', padding: '40px', borderRadius: '0', fontSize: '12px', maxHeight: 'none', overflow: 'visible' })
                clone.querySelectorAll('th, td').forEach(td => td.style.border = '1px solid #ccc')
                clone.querySelectorAll('th').forEach(th => th.style.background = '#f5f5f5')
                clone.querySelectorAll('h1, h2, h3, h4').forEach(h => h.style.color = '#000')
                window.html2pdf().set({ margin: 10, pagebreak: { mode: 'avoid-all' }, filename: `расчётный_лист_${emp.name}.pdf`, image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(clone).save()
              }}><Download size={13} /> PDF</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function PayrollModal({ employees, onClose }) {
  const toast = useToast()
  const now = new Date()
  const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [month, setMonth] = useState(defaultMonth)
  const [rows, setRows] = useState(employees.map(e => ({ ...e, workDays: '22', bonus: '0' })))
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const updateRow = (id, field, val) => setRows(rs => rs.map(r => r.id === id ? { ...r, [field]: val } : r))

  const calcRow = (r) => {
    const salary = Number(r.salary) || 0, days = Number(r.workDays) || 22, bonus = Number(r.bonus) || 0
    const gross = Math.round(salary / 22 * days) + bonus
    const ndfl = Math.round(gross * 0.12), inps = Math.round(gross * 0.04)
    return { gross, ndfl, inps, net: gross - ndfl - inps }
  }

  const totalGross = rows.reduce((s, r) => s + calcRow(r).gross, 0)
  const totalTax = rows.reduce((s, r) => { const c = calcRow(r); return s + c.ndfl + c.inps }, 0)
  const totalNet = rows.reduce((s, r) => s + calcRow(r).net, 0)
  const monthLabel = new Date(month + '-01').toLocaleString('ru-RU', { month: 'long', year: 'numeric' })

  const generate = async () => {
    setLoading(true); setResult(null)
    try {
      const { data: settings } = await supabase.from('settings').select('*').limit(1).maybeSingle()
      const company = settings?.company || 'Ваша компания'
      const items = rows.map((r, i) => {
        const c = calcRow(r)
        return { num: i + 1, name: r.name, position: r.position || '—', salary: String(r.salary), days: r.workDays, bonus: r.bonus, ndfl: String(c.ndfl), inps: String(c.inps), net: String(c.net) }
      })
      const prompt = `Создай зарплатную ведомость за ${monthLabel} для компании "${company}".\nСотрудники: ${JSON.stringify(items)}\nИтого начислено: ${totalGross}, итого налогов: ${totalTax}, итого к выплате: ${totalNet}.\nВерни строго в формате [DOCUMENT]...[/DOCUMENT] с полным JSON типа payroll включая поле items.`
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', text: prompt }] }) })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      const m = data.text.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
      if (m) {
        try { setResult(JSON.parse(m[1].trim())); toast('Ведомость сформирована') }
        catch { toast('Ошибка парсинга ответа ИИ', 'error') }
      } else toast('ИИ не вернул документ', 'error')
    } catch (e) { toast('Ошибка: ' + e.message, 'error') }
    finally { setLoading(false) }
  }

  const thS = { padding: '8px 10px', fontSize: 11, color: 'var(--muted)', fontWeight: 600, borderBottom: '1px solid var(--border)', background: 'var(--bg-dark)', textAlign: 'left', whiteSpace: 'nowrap' }
  const tdS = { padding: '7px 10px', fontSize: 13, borderBottom: '1px solid var(--border-light)' }
  const inpS = { background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 8px', color: 'var(--text)', fontSize: 13, width: '100%', fontFamily: 'inherit', outline: 'none' }

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal fade-up" style={{ maxWidth: 900, width: '98vw' }}>
        <div className="modal-header">
          <span className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><ClipboardList size={18} /> Зарплатная ведомость</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="form-group">
          <label className="label">Месяц</label>
          <input className="input" type="month" value={month} onChange={e => setMonth(e.target.value)} style={{ width: 200 }} />
        </div>
        <div style={{ overflowX: 'auto', marginBottom: 16, border: '1px solid var(--border)', borderRadius: 'var(--radius-md)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 640 }}>
            <thead><tr>{['ФИО','Должность','Оклад','Дней','Премия','НДФЛ','ИНПС','На руки'].map(h => <th key={h} style={thS}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((r, i) => {
                const c = calcRow(r)
                return (
                  <tr key={r.id} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                    <td style={{ ...tdS, fontWeight: 600 }}>{r.name}</td>
                    <td style={{ ...tdS, color: 'var(--muted)' }}>{r.position}</td>
                    <td style={tdS}>{fmt(r.salary)}</td>
                    <td style={tdS}><input style={inpS} type="number" min="1" max="31" value={r.workDays} onChange={e => updateRow(r.id, 'workDays', e.target.value)} /></td>
                    <td style={tdS}><input style={inpS} type="number" min="0" value={r.bonus} onChange={e => updateRow(r.id, 'bonus', e.target.value)} /></td>
                    <td style={{ ...tdS, color: 'var(--red)' }}>{fmt(c.ndfl)}</td>
                    <td style={{ ...tdS, color: 'var(--orange)' }}>{fmt(c.inps)}</td>
                    <td style={{ ...tdS, color: 'var(--green)', fontWeight: 700 }}>{fmt(c.net)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 24, marginBottom: 16, flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>Начислено: <b style={{ color: '#7cb3ff' }}>{fmt(totalGross)} сум</b></span>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>Налоги: <b style={{ color: 'var(--red)' }}>{fmt(totalTax)} сум</b></span>
          <span style={{ color: 'var(--muted)', fontSize: 13 }}>К выплате: <b style={{ color: 'var(--green)' }}>{fmt(totalNet)} сум</b></span>
        </div>
        <button className="btn btn-primary" onClick={generate} disabled={loading} style={{ width: '100%', padding: 12, marginBottom: result ? 20 : 0 }}>
          {loading ? 'Генерация ведомости...' : <><Sparkles size={16} /> Сформировать ведомость через ИИ</>}
        </button>
        {result && <div style={{ marginTop: 16 }}><DocumentCard doc={result} /></div>}
      </div>
    </div>
  )
}

export default function EmployeesPage() {
  const toast = useToast()
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [payslipEmp, setPayslipEmp] = useState(null)
  const [showPayroll, setShowPayroll] = useState(false)

  const fetchEmps = async () => {
    setLoading(true)
    const { data } = await supabase.from('employees').select('*').order('created_at', { ascending: false })
    setEmployees(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchEmps() }, [])

  const deleteEmp = async (id) => {
    if (!confirm('Удалить сотрудника?')) return
    await supabase.from('employees').delete().eq('id', id)
    toast('Сотрудник удалён')
    fetchEmps()
  }

  const totalSalary = employees.reduce((s, e) => s + Number(e.salary || 0), 0)

  return (
    <div style={{ padding: '24px 28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 className="page-title"><Users /> Сотрудники</h1>
          <p className="page-subtitle">Управление персоналом и расчётными листами</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {employees.length > 0 && (
            <button className="btn btn-ghost" onClick={() => setShowPayroll(true)}><ClipboardList size={16} /> Ведомость</button>
          )}
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}><Plus size={16} /> Добавить</button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Всего сотрудников', val: employees.length, icon: Users, unit: 'чел.', cls: 'stat-blue', color: 'var(--accent)' },
          { label: 'ФОТ (оклады)', val: totalSalary.toLocaleString('ru-RU'), icon: Briefcase, unit: 'сум', cls: 'stat-blue', color: '#7cb3ff' },
          { label: 'Соцналог (12%)', val: (totalSalary * 0.12).toLocaleString('ru-RU'), icon: CreditCard, unit: 'сум', cls: 'stat-purple', color: 'var(--purple)' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.cls} fade-up`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase' }}>{s.label}</span>
              <s.icon size={16} style={{ color: s.color, opacity: 0.6 }} />
            </div>
            <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.val}</div>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>{s.unit}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted)' }}>Загрузка...</div>
      ) : employees.length === 0 ? (
        <div className="empty-state">
          <UserCircle size={48} />
          <h3>Сотрудников нет</h3>
          <p>Добавьте первого сотрудника</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(340px,1fr))', gap: 16 }}>
          {employees.map((e, i) => (
            <EmployeeCard key={e.id} emp={e} idx={i} onDelete={deleteEmp} onPayslip={setPayslipEmp} />
          ))}
        </div>
      )}

      {showAdd && <AddModal onClose={() => setShowAdd(false)} onAdded={fetchEmps} />}
      {payslipEmp && <PayslipModal emp={payslipEmp} onClose={() => setPayslipEmp(null)} />}
      {showPayroll && employees.length > 0 && <PayrollModal employees={employees} onClose={() => setShowPayroll(false)} />}
    </div>
  )
}
