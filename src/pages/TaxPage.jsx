import { useState } from 'react'
import {
  Calculator, Briefcase, MessageSquare, AlertTriangle, Info,
  CalendarDays, Landmark, Banknote,
} from 'lucide-react'

const fmt = n => Number(n || 0).toLocaleString('ru-RU')

function ResultCard({ label, val, color, bold, icon: Icon }) {
  return (
    <div style={{
      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '12px 16px',
      background: 'var(--bg-elevated)', borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border)',
      transition: 'var(--transition)',
    }}>
      <span style={{ fontSize: 13, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
        {Icon && <Icon size={14} style={{ color, opacity: 0.7 }} />}
        {label}
      </span>
      <span style={{ fontSize: bold ? 16 : 14, fontWeight: bold ? 800 : 600, color }}>{fmt(val)} сум</span>
    </div>
  )
}

export default function TaxPage({ onNavigate }) {
  const [mode, setMode] = useState('usn4')
  const [rev, setRev] = useState('')
  const [period, setPeriod] = useState('month')
  const [result, setResult] = useState(null)

  const [sal, setSal] = useState('')
  const [salResult, setSalResult] = useState(null)

  const periodMultiplier = period === 'quarter' ? 3 : period === 'year' ? 12 : 1

  const calcTax = () => {
    const r = (parseFloat(rev.replace(/\s/g, '')) || 0) * periodMultiplier
    if (mode === 'usn4') {
      const tax = r * 0.04, soc = r * 0.12, inps = r * 0.04
      setResult({
        rows: [
          { label: 'Выручка', val: r, color: '#7cb3ff', icon: Banknote },
          { label: 'Налог с оборота (4%)', val: tax, color: 'var(--red)', icon: Landmark },
          { label: 'Социальный налог (12%)', val: soc, color: 'var(--orange)', icon: Landmark },
          { label: 'ИНПС (4%)', val: inps, color: 'var(--orange)', icon: Landmark },
          { label: 'ИТОГО к уплате', val: tax + soc + inps, color: 'var(--red)', bold: true, icon: Calculator },
        ],
        note: `ИП (УСН торговля 4%) · ${period === 'month' ? 'Месяц' : period === 'quarter' ? 'Квартал' : 'Год'} · Срок: до 15 числа следующего месяца`,
      })
    } else if (mode === 'usn6') {
      const tax = r * 0.06, soc = r * 0.12, inps = r * 0.04
      setResult({
        rows: [
          { label: 'Выручка', val: r, color: '#7cb3ff', icon: Banknote },
          { label: 'Налог с оборота (6%)', val: tax, color: 'var(--red)', icon: Landmark },
          { label: 'Социальный налог (12%)', val: soc, color: 'var(--orange)', icon: Landmark },
          { label: 'ИНПС (4%)', val: inps, color: 'var(--orange)', icon: Landmark },
          { label: 'ИТОГО к уплате', val: tax + soc + inps, color: 'var(--red)', bold: true, icon: Calculator },
        ],
        note: `ИП (УСН услуги 6%) · ${period === 'month' ? 'Месяц' : period === 'quarter' ? 'Квартал' : 'Год'} · Срок: до 15 числа следующего месяца`,
      })
    } else {
      const nds = r * 0.12, profit = r * 0.25, soc = r * 0.12
      setResult({
        rows: [
          { label: 'Выручка', val: r, color: '#7cb3ff', icon: Banknote },
          { label: 'НДС (12%)', val: nds, color: 'var(--red)', icon: Landmark },
          { label: 'Налог на прибыль (25%)', val: profit, color: 'var(--red)', icon: Landmark },
          { label: 'Социальный налог (12%)', val: soc, color: 'var(--orange)', icon: Landmark },
          { label: 'ИТОГО к уплате', val: nds + profit + soc, color: 'var(--red)', bold: true, icon: Calculator },
        ],
        note: `ООО (ОСН) · ${period === 'month' ? 'Месяц' : period === 'quarter' ? 'Квартал' : 'Год'} · Квартальная отчётность`,
      })
    }
  }

  const calcSalary = () => {
    const s = parseFloat(sal.replace(/\s/g, '')) || 0
    const ndfl = s * 0.12, inps = s * 0.04, soc = s * 0.12, net = s - ndfl - inps
    setSalResult({
      rows: [
        { label: 'Оклад (брутто)', val: s, color: '#7cb3ff', icon: Banknote },
        { label: 'НДФЛ 12% (удерж. с сотрудника)', val: ndfl, color: 'var(--red)', icon: Landmark },
        { label: 'ИНПС 4% (удерж. с сотрудника)', val: inps, color: 'var(--orange)', icon: Landmark },
        { label: 'Соцналог 12% (платит работодатель)', val: soc, color: 'var(--orange)', icon: Landmark },
        { label: 'На руки (нетто)', val: net, color: 'var(--green)', bold: true, icon: Banknote },
        { label: 'Итого расход работодателя', val: s + soc, color: 'var(--red)', icon: Calculator },
      ],
    })
  }

  const MODES = [
    { v: 'usn4', l: 'ИП УСН 4%' },
    { v: 'usn6', l: 'ИП УСН 6%' },
    { v: 'osn', l: 'ООО ОСН' },
  ]

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header">
        <h1 className="page-title"><Calculator /> Налоговые калькуляторы</h1>
        <p className="page-subtitle">Расчёт налогов по законодательству Республики Узбекистан</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Tax calculator */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 18, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Calculator size={18} style={{ color: 'var(--accent)' }} /> Калькулятор налогов
          </h3>

          <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
            {MODES.map(({ v, l }) => (
              <button key={v}
                onClick={() => { setMode(v); setResult(null) }}
                className={`btn btn-sm ${mode === v ? 'btn-primary' : 'btn-ghost'}`}
                style={{ borderRadius: 20 }}
              >{l}</button>
            ))}
          </div>

          <div className="form-group">
            <label className="label">Выручка за период (сум)</label>
            <input className="input" type="text" placeholder="10 000 000"
              value={rev} onChange={e => setRev(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="label">Период</label>
            <select className="input" value={period} onChange={e => setPeriod(e.target.value)}>
              <option value="month">Текущий месяц</option>
              <option value="quarter">Квартал (×3)</option>
              <option value="year">Год (×12)</option>
            </select>
          </div>

          <button className="btn btn-primary" onClick={calcTax} style={{ width: '100%', padding: 11 }}>
            Рассчитать налоги
          </button>

          {result && (
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {result.rows.map((r, i) => <ResultCard key={i} {...r} />)}
              <div className="alert alert-info"><CalendarDays size={14} /> {result.note}</div>
              <div className="alert alert-warning"><AlertTriangle size={14} /> Проверьте актуальные ставки на my.soliq.uz</div>
              <button className="btn btn-ghost" style={{ width: '100%', marginTop: 4 }}
                onClick={() => onNavigate?.('Объясни подробнее как рассчитать мои налоги в Узбекистане')}>
                <MessageSquare size={14} /> Спросить ИИ подробнее
              </button>
            </div>
          )}
        </div>

        {/* Salary calculator */}
        <div className="card" style={{ padding: 24 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 4, fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Briefcase size={18} style={{ color: 'var(--accent)' }} /> Калькулятор зарплаты
          </h3>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 18 }}>Оклад → удержания → сумма на руки</p>

          <div className="form-group">
            <label className="label">Оклад сотрудника (сум)</label>
            <input className="input" type="text" placeholder="5 000 000"
              value={sal} onChange={e => setSal(e.target.value)} />
          </div>

          <button className="btn btn-primary" onClick={calcSalary} style={{ width: '100%', padding: 11 }}>
            Рассчитать зарплату
          </button>

          {salResult && (
            <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {salResult.rows.map((r, i) => <ResultCard key={i} {...r} />)}
              <div className="alert alert-warning"><AlertTriangle size={14} /> Проверьте на my.soliq.uz</div>
              <button className="btn btn-ghost" style={{ width: '100%', marginTop: 4 }}
                onClick={() => onNavigate?.('Объясни как правильно рассчитать зарплату с учётом всех налогов в Узбекистане')}>
                <MessageSquare size={14} /> Спросить ИИ о зарплате
              </button>
            </div>
          )}

          <hr className="divider" />

          <div style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.8 }}>
            <p style={{ fontWeight: 600, color: 'var(--text)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Info size={14} /> Справка по ставкам (2026)
            </p>
            {[
              ['НДФЛ', '12% — удерживается с зарплаты сотрудника'],
              ['ИНПС', '4% работник + 1% работодатель'],
              ['Соцналог', '12% — платит работодатель сверху'],
              ['УСН (услуги)', '6% от выручки'],
              ['УСН (торговля)', '4% от выручки'],
              ['НДС', '12% при обороте > 1 млрд сум/год'],
            ].map(([t, d]) => (
              <div key={t} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                <span style={{ color: 'var(--accent)', fontWeight: 600, minWidth: 120 }}>{t}</span>
                <span>{d}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
