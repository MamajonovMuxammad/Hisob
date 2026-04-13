import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useToast } from '../components/Toast'
import {
  Settings, Save, Trash2, ExternalLink, Database, Rocket,
  Building, Info, Cpu, Shield, Server,
} from 'lucide-react'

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

const TABS = [
  { id: 'company', label: 'Реквизиты', icon: Building },
  { id: 'system', label: 'Система', icon: Server },
  { id: 'about', label: 'О приложении', icon: Info },
]

export default function SettingsPage() {
  const toast = useToast()
  const [form, setForm] = useState({})
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('company')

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
        <p className="page-subtitle">Реквизиты компании и системные параметры</p>
      </div>

      {/* Tab switcher */}
      <div className="toggle-group" style={{ marginBottom: 24 }}>
        {TABS.map(t => (
          <button key={t.id}
            className={`toggle-btn${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'company' && (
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
            {saved && <span style={{ fontSize: 14, color: 'var(--green)' }}>Данные сохранены в Supabase</span>}
          </div>
        </div>
      )}

      {activeTab === 'system' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, maxWidth: 860 }}>
          <div className="card fade-up" style={{ padding: 24 }}>
            <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Database size={18} style={{ color: 'var(--accent)' }} /> Данные Supabase
            </h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 14 }}>
              Все документы, транзакции и сотрудники хранятся в Supabase.
            </p>
            <div style={{ background: 'var(--bg-dark)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '12px 14px', fontFamily: 'monospace', fontSize: 12, lineHeight: 2 }}>
              <div style={{ color: 'var(--green)' }}>VITE_SUPABASE_URL=...</div>
              <div style={{ color: 'var(--green)' }}>VITE_SUPABASE_ANON_KEY=...</div>
              <div style={{ color: '#7cb3ff' }}>NVIDIA_API_KEY=...</div>
            </div>
            <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer"
              className="btn btn-ghost btn-sm" style={{ marginTop: 12, display: 'inline-flex' }}>
              <ExternalLink size={13} /> Supabase Dashboard
            </a>
          </div>

          <div className="card fade-up" style={{ padding: 24, animationDelay: '0.1s' }}>
            <h3 style={{ fontWeight: 700, fontSize: 15, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Rocket size={18} style={{ color: 'var(--accent)' }} /> Деплой на Vercel
            </h3>
            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.7, marginBottom: 14 }}>
              Проект готов к деплою. Добавьте env переменные в настройках проекта на Vercel.
            </p>
            <div className="alert alert-info" style={{ marginBottom: 12 }}>
              <Shield size={14} /> NVIDIA API ключ хранится только на сервере, не в браузере.
            </div>
            <a href="https://vercel.com/new" target="_blank" rel="noreferrer"
              className="btn btn-ghost btn-sm" style={{ display: 'inline-flex' }}>
              <ExternalLink size={13} /> Vercel
            </a>
          </div>
        </div>
      )}

      {activeTab === 'about' && (
        <div className="card fade-up" style={{ padding: 28, maxWidth: 600 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
            <div style={{
              width: 48, height: 48, borderRadius: 'var(--radius-md)',
              background: 'var(--gradient-primary)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Cpu size={24} color="#fff" />
            </div>
            <div>
              <h3 style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-bright)' }}>Hisob.AI</h3>
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>ИИ-бухгалтер для Узбекистана</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Модель ИИ', value: 'NVIDIA NIM — Llama 3.3 70B', icon: Cpu },
              { label: 'Фронтенд', value: 'React 18 + Vite 5', icon: Server },
              { label: 'База данных', value: 'Supabase (PostgreSQL)', icon: Database },
              { label: 'Хостинг', value: 'Vercel Serverless', icon: Rocket },
            ].map(item => (
              <div key={item.label} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 14px', background: 'var(--bg-elevated)',
                borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
              }}>
                <item.icon size={16} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>{item.label}</div>
                  <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{item.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="alert alert-info" style={{ marginTop: 16 }}>
            <Info size={14} /> Все данные хранятся в вашей базе Supabase. ИИ не имеет доступа к данным напрямую — только по вашему запросу.
          </div>
        </div>
      )}
    </div>
  )
}
