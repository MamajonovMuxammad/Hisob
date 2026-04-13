import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import { Settings, Save, Trash2, Building, Shield } from 'lucide-react'

const FIELDS = [
  { key: 'company',    label: 'Название организации',     ph: 'ООО "Ваш Бизнес"',          full: true },
  { key: 'inn',        label: 'ИНН',                      ph: '123456789' },
  { key: 'oked',       label: 'ОКЭД (вид деятельности)',   ph: '62010 — IT услуги' },
  { key: 'tax_system', label: 'Система налогообложения',   ph: 'УСН / ОСН' },
  { key: 'address',    label: 'Юридический адрес',         ph: 'г. Ташкент, ул. Амира Темура, 1', full: true },
  { key: 'bank',       label: 'Банк',                     ph: 'Ipak Yuli Bank' },
  { key: 'account',    label: 'Расчётный счёт',            ph: '20208000000000000001' },
  { key: 'director',   label: 'Директор (ФИО)',            ph: 'Иванов Иван Иванович' },
  { key: 'accountant', label: 'Главный бухгалтер',         ph: 'ИИ-Бухгалтер' },
]

export default function SettingsPage() {
  const toast = useToast()
  const [form, setForm] = useState({})
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.from('settings').select('*').limit(1).maybeSingle().then(({ data }) => {
      if (data) setForm(data)
      setLoading(false)
    })
  }, [])

  const save = async () => {
    setLoading(true)
    if (form.id) {
      await supabase.from('settings').update({ ...form, updated_at: new Date() }).eq('id', form.id)
    } else {
      const { data } = await supabase.from('settings').insert(form).select().single()
      if (data) setForm(data)
    }
    setLoading(false)
    setSaved(true)
    toast('Настройки сохранены')
    setTimeout(() => setSaved(false), 2500)
  }

  const reset = async () => {
    if (!confirm('Сбросить все настройки?')) return
    if (form.id) await supabase.from('settings').delete().eq('id', form.id)
    setForm({})
  }

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header">
        <h1 className="page-title"><Settings /> Настройки</h1>
        <p className="page-subtitle">Реквизиты компании для генерации документов</p>
      </div>

      <div className="card fade-up" style={{ padding: 28, maxWidth: 860 }}>
        <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Building size={18} style={{ color: 'var(--accent)' }} /> Реквизиты компании
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          {FIELDS.map(f => (
            <div key={f.key} style={{ gridColumn: f.full ? '1 / -1' : 'auto' }}>
              <label className="label">{f.label}</label>
              <input className="input" placeholder={f.ph}
                value={form[f.key] || ''}
                onChange={e => setForm(fm => ({ ...fm, [f.key]: e.target.value }))} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 22 }}>
          <button className="btn btn-primary" onClick={save} disabled={loading} style={{ padding: '11px 28px' }}>
            {loading ? 'Загрузка...' : saved ? <><Shield size={16} /> Сохранено!</> : <><Save size={16} /> Сохранить</>}
          </button>
          <button className="btn btn-ghost btn-sm" onClick={reset}><Trash2 size={14} /> Сбросить</button>
          {saved && <span style={{ fontSize: 14, color: 'var(--green)' }}>Данные сохранены</span>}
        </div>
      </div>
    </div>
  )
}
