import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useToast } from '../components/Toast'
import DocumentCard from '../components/DocumentCard'
import {
  FileText, CheckCircle, Package, FileSignature, Banknote,
  ArrowLeft, RefreshCw, Eye, Trash2, Sparkles, Plus, Filter,
  FolderOpen,
} from 'lucide-react'

const UNITS_GOODS = ['шт', 'кг', 'г', 'т', 'л', 'мл', 'м', 'м²', 'м³', 'уп', 'компл', 'пара', 'рулон', 'лист', 'услуга']
const UNITS_WORK  = ['час', 'день', 'месяц', 'шт', 'услуга', 'работа', 'м²', 'м']
const VAT_OPTIONS = [
  { label: 'Без НДС', rate: 0 },
  { label: 'НДС 12%', rate: 0.12 },
]
const fmt = n => Number(n || 0).toLocaleString('ru-RU')
const newItem = () => ({ id: Date.now() + Math.random(), name: '', qty: '1', unit: 'шт', price: '' })
const newWork  = () => ({ id: Date.now() + Math.random(), name: '', unit: 'услуга', qty: '1', price: '' })

function ItemsTable({ items, setItems, units, mode = 'goods' }) {
  const thStyle = {
    padding: '8px 8px', fontSize: 11, color: 'var(--muted)', fontWeight: 600,
    borderBottom: '1px solid var(--border)', textAlign: 'left', whiteSpace: 'nowrap',
    background: 'var(--bg-dark)',
  }
  const inpStyle = {
    background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6,
    padding: '5px 8px', color: 'var(--text)', fontSize: 13, width: '100%',
    fontFamily: 'inherit', outline: 'none',
  }
  const update = (id, field, val) =>
    setItems(its => its.map(it => it.id === id ? { ...it, [field]: val } : it))

  return (
    <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', marginBottom: 16 }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
        <thead>
          <tr>
            <th style={{ ...thStyle, width: 36 }}>№</th>
            <th style={thStyle}>Наименование</th>
            {mode === 'goods' ? (
              <><th style={{ ...thStyle, width: 90 }}>Кол-во</th><th style={{ ...thStyle, width: 90 }}>Ед.изм</th><th style={{ ...thStyle, width: 110 }}>Цена</th></>
            ) : (
              <><th style={{ ...thStyle, width: 90 }}>Ед.изм</th><th style={{ ...thStyle, width: 90 }}>Кол-во</th><th style={{ ...thStyle, width: 110 }}>Цена</th></>
            )}
            <th style={{ ...thStyle, width: 110 }}>Сумма</th>
            <th style={{ ...thStyle, width: 36 }}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => {
            const total = (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)
            return (
              <tr key={it.id} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                <td style={{ padding: '6px 8px', color: 'var(--muted-dark)', fontSize: 12 }}>{i + 1}</td>
                <td style={{ padding: '6px 8px' }}>
                  <input style={inpStyle} placeholder="Наименование" value={it.name} onChange={e => update(it.id, 'name', e.target.value)} />
                </td>
                {mode === 'goods' ? (
                  <>
                    <td style={{ padding: '6px 8px' }}><input style={inpStyle} type="number" min="0" placeholder="1" value={it.qty} onChange={e => update(it.id, 'qty', e.target.value)} /></td>
                    <td style={{ padding: '6px 8px' }}><select style={inpStyle} value={it.unit} onChange={e => update(it.id, 'unit', e.target.value)}>{units.map(u => <option key={u}>{u}</option>)}</select></td>
                  </>
                ) : (
                  <>
                    <td style={{ padding: '6px 8px' }}><select style={inpStyle} value={it.unit} onChange={e => update(it.id, 'unit', e.target.value)}>{units.map(u => <option key={u}>{u}</option>)}</select></td>
                    <td style={{ padding: '6px 8px' }}><input style={inpStyle} type="number" min="0" placeholder="1" value={it.qty} onChange={e => update(it.id, 'qty', e.target.value)} /></td>
                  </>
                )}
                <td style={{ padding: '6px 8px' }}><input style={inpStyle} type="number" min="0" placeholder="0" value={it.price} onChange={e => update(it.id, 'price', e.target.value)} /></td>
                <td style={{ padding: '6px 8px', color: '#7cb3ff', fontWeight: 600, fontSize: 13 }}>{fmt(total)}</td>
                <td style={{ padding: '6px 8px' }}>
                  {items.length > 1 && (
                    <button onClick={() => setItems(its => its.filter(x => x.id !== it.id))}
                      style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', display: 'flex' }}>
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function InvoiceForm({ onGenerate, loading, settings }) {
  const [form, setForm] = useState({ buyer: '', inn: '', address: '', bank: '', number: 'СФ-001', date: new Date().toISOString().slice(0, 10), vat: 0 })
  const [items, setItems] = useState([newItem()])
  const subtotal = items.reduce((s, it) => s + (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0), 0)
  const vat = subtotal * form.vat
  const total = subtotal + vat
  const f = (k, v) => setForm(prev => ({ ...prev, [k]: v }))
  const inp = (label, key, ph) => (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label className="label">{label}</label>
      <input className="input" placeholder={ph || label} value={form[key]} onChange={e => f(key, e.target.value)} />
    </div>
  )
  const handleGenerate = () => {
    const itemsData = items.map((it, i) => ({ num: i + 1, name: it.name, qty: it.qty, unit: it.unit, price: it.price, total: String((parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)) }))
    onGenerate({ docType: 'invoice', fields: { Поставщик: settings.company || '___', 'ИНН поставщика': settings.inn || '___', Покупатель: form.buyer, 'ИНН покупателя': form.inn, 'р/с, Банк': form.bank, 'Номер': form.number, 'Дата': form.date }, items: itemsData, subtotal: String(subtotal), vat: String(Math.round(vat)), total: String(Math.round(total)) })
  }
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 16 }}>
        {inp('Номер', 'number', 'СФ-001')}
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Дата</label><input className="input" type="date" value={form.date} onChange={e => f('date', e.target.value)} /></div>
        {inp('Покупатель (организация/ФИО)', 'buyer')}{inp('ИНН покупателя', 'inn')}{inp('Адрес покупателя', 'address')}{inp('Банк и р/с покупателя', 'bank')}
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Товары / услуги</p>
      <ItemsTable items={items} setItems={setItems} units={UNITS_GOODS} mode="goods" />
      <button onClick={() => setItems(its => [...its, newItem()])} className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}><Plus size={14} /> Добавить строку</button>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">НДС</label><select className="input" style={{ width: 'auto' }} value={form.vat} onChange={e => f('vat', parseFloat(e.target.value))}>{VAT_OPTIONS.map(v => <option key={v.label} value={v.rate}>{v.label}</option>)}</select></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginLeft: 'auto' }}>
          <div style={{ display: 'flex', gap: 40, justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)', fontSize: 13 }}>Итого:</span><span style={{ color: 'var(--text)', fontWeight: 600 }}>{fmt(subtotal)} сум</span></div>
          {vat > 0 && <div style={{ display: 'flex', gap: 40, justifyContent: 'space-between' }}><span style={{ color: 'var(--muted)', fontSize: 13 }}>НДС 12%:</span><span style={{ color: 'var(--orange)', fontWeight: 600 }}>{fmt(Math.round(vat))} сум</span></div>}
          <div style={{ display: 'flex', gap: 40, justifyContent: 'space-between' }}><span style={{ color: 'var(--accent)', fontSize: 14, fontWeight: 700 }}>ИТОГО:</span><span style={{ color: 'var(--accent)', fontWeight: 800, fontSize: 15 }}>{fmt(Math.round(total))} сум</span></div>
        </div>
      </div>
      <button className="btn btn-primary" onClick={handleGenerate} disabled={loading} style={{ width: '100%', padding: 12 }}>{loading ? 'Генерация...' : <><Sparkles size={16} /> Сгенерировать через ИИ</>}</button>
    </div>
  )
}

function WaybillForm({ onGenerate, loading, settings }) {
  const [form, setForm] = useState({ receiver: '', inn: '', address: '', driver: '', number: 'НК-001', date: new Date().toISOString().slice(0, 10), vat: 0 })
  const [items, setItems] = useState([newItem()])
  const subtotal = items.reduce((s, it) => s + (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0), 0)
  const vat = subtotal * form.vat; const total = subtotal + vat
  const f = (k, v) => setForm(prev => ({ ...prev, [k]: v }))
  const handleGenerate = () => {
    const itemsData = items.map((it, i) => ({ num: i + 1, name: it.name, qty: it.qty, unit: it.unit, price: it.price, total: String((parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)) }))
    onGenerate({ docType: 'waybill', fields: { Поставщик: settings.company || '___', 'ИНН поставщика': settings.inn || '___', Получатель: form.receiver, 'ИНН получателя': form.inn, 'Адрес доставки': form.address, 'Водитель/Автомобиль': form.driver, 'Номер': form.number, 'Дата': form.date }, items: itemsData, subtotal: String(subtotal), vat: String(Math.round(vat)), total: String(Math.round(total)) })
  }
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 16 }}>
        {[['Номер', 'number', 'НК-001'], ['Получатель', 'receiver'], ['ИНН получателя', 'inn'], ['Адрес доставки', 'address'], ['Водитель/Автомобиль', 'driver']].map(([label, key, ph]) => (
          <div key={key} className="form-group" style={{ marginBottom: 0 }}><label className="label">{label}</label><input className="input" placeholder={ph || label} value={form[key]} onChange={e => f(key, e.target.value)} /></div>
        ))}
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Дата</label><input className="input" type="date" value={form.date} onChange={e => f('date', e.target.value)} /></div>
      </div>
      <p style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600, marginBottom: 8, textTransform: 'uppercase' }}>Товары</p>
      <ItemsTable items={items} setItems={setItems} units={UNITS_GOODS} mode="goods" />
      <button onClick={() => setItems(its => [...its, newItem()])} className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}><Plus size={14} /> Добавить строку</button>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">НДС</label><select className="input" style={{ width: 'auto' }} value={form.vat} onChange={e => f('vat', parseFloat(e.target.value))}>{VAT_OPTIONS.map(v => <option key={v.label} value={v.rate}>{v.label}</option>)}</select></div>
        <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {vat > 0 && <div style={{ display: 'flex', gap: 40 }}><span style={{ color: 'var(--muted)', fontSize: 13 }}>НДС:</span><span style={{ color: 'var(--orange)' }}>{fmt(Math.round(vat))} сум</span></div>}
          <div style={{ display: 'flex', gap: 40 }}><span style={{ color: 'var(--accent)', fontWeight: 700 }}>ИТОГО:</span><span style={{ color: 'var(--accent)', fontWeight: 800, fontSize: 15 }}>{fmt(Math.round(total))} сум</span></div>
        </div>
      </div>
      <button className="btn btn-primary" onClick={handleGenerate} disabled={loading} style={{ width: '100%', padding: 12 }}>{loading ? 'Генерация...' : <><Sparkles size={16} /> Сгенерировать через ИИ</>}</button>
    </div>
  )
}

function ActForm({ onDirect, settings }) {
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({
    number: 'АВР-001', date: today,
    client: '', clientDirector: '', clientInn: '',
    contractNumber: '', contractDate: today,
    workAddress: '',
    conclusion: 'Работы выполнены в соответствии с требованиями Договора. Претензий к качеству и сроку выполнения работ нет.',
    vat: 0,
  })
  const [items, setItems] = useState([newWork()])
  const subtotal = items.reduce((s, it) => s + (parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0), 0)
  const vat = subtotal * form.vat; const total = subtotal + vat
  const f = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const fmtDate = (d) => {
    if (!d) return '___'
    const dt = new Date(d + 'T00:00:00')
    return dt.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const handleCreate = () => {
    const exec = settings.company || '___'
    const execDir = settings.director || '___'
    const cl = form.client || '___'
    const clDir = form.clientDirector || '___'

    const preamble = `${cl} (далее — Заказчик) в лице ${clDir}, действующего на основании Устава, с одной стороны и ${exec} (далее — Исполнитель) в лице ${execDir}, действующего на основании Устава, с другой стороны, совместно именуемые "Стороны", составили настоящий акт в соответствии с Договором ${form.contractNumber || '___'} от ${fmtDate(form.contractDate)} (далее — Договор).`

    const itemsData = items.filter(it => it.name.trim()).map((it, i) => ({
      num: i + 1, name: it.name, unit: it.unit, qty: it.qty, price: String(parseFloat(it.price) || 0),
      total: String((parseFloat(it.qty) || 0) * (parseFloat(it.price) || 0)),
    }))

    const sections = []
    if (form.workAddress) {
      sections.push({ title: '', content: `Работы выполнены по адресу: ${form.workAddress}.` })
    }
    if (form.conclusion) {
      sections.push({ title: '', content: form.conclusion })
    }
    sections.push({ title: '', content: `Акт составлен в двух экземплярах равной юридической силы, по одному каждой Стороне.` })

    onDirect({
      type: 'act',
      title: `Акт сдачи-приёмки выполненных работ от ${fmtDate(form.date)} № ${form.number}`,
      date: fmtDate(form.date),
      fields: {},
      preamble,
      sections,
      items: itemsData,
      subtotal: String(Math.round(subtotal)),
      vat: String(Math.round(vat)),
      total: String(Math.round(total)),
      footer: '',
    })
  }

  const sectionTitle = (text) => (
    <p style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700, marginBottom: 4, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>{text}</p>
  )

  return (
    <div>
      {sectionTitle('Реквизиты акта')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 12 }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Номер акта</label><input className="input" placeholder="АВР-001" value={form.number} onChange={e => f('number', e.target.value)} /></div>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Дата акта</label><input className="input" type="date" value={form.date} onChange={e => f('date', e.target.value)} /></div>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Номер договора</label><input className="input" placeholder="ДУ-001" value={form.contractNumber} onChange={e => f('contractNumber', e.target.value)} /></div>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Дата договора</label><input className="input" type="date" value={form.contractDate} onChange={e => f('contractDate', e.target.value)} /></div>
      </div>

      {sectionTitle('Заказчик')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 12 }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Организация заказчика</label><input className="input" placeholder='ООО "Пример"' value={form.client} onChange={e => f('client', e.target.value)} /></div>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Директор заказчика</label><input className="input" placeholder="Иванов И.И." value={form.clientDirector} onChange={e => f('clientDirector', e.target.value)} /></div>
      </div>

      {sectionTitle('Место выполнения работ')}
      <div className="form-group" style={{ marginBottom: 12 }}>
        <input className="input" placeholder="г. Ташкент, ул. ..." value={form.workAddress} onChange={e => f('workAddress', e.target.value)} />
      </div>

      {sectionTitle('Выполненные работы / услуги')}
      <ItemsTable items={items} setItems={setItems} units={UNITS_WORK} mode="work" />
      <button onClick={() => setItems(its => [...its, newWork()])} className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}><Plus size={14} /> Добавить строку</button>

      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 16, flexWrap: 'wrap' }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">НДС</label><select className="input" style={{ width: 'auto' }} value={form.vat} onChange={e => f('vat', parseFloat(e.target.value))}>{VAT_OPTIONS.map(v => <option key={v.label} value={v.rate}>{v.label}</option>)}</select></div>
        <div style={{ marginLeft: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', gap: 40 }}><span style={{ color: 'var(--muted)', fontSize: 13 }}>Итого:</span><span style={{ fontWeight: 600 }}>{fmt(subtotal)} сум</span></div>
          {vat > 0 && <div style={{ display: 'flex', gap: 40 }}><span style={{ color: 'var(--muted)', fontSize: 13 }}>НДС 12%:</span><span style={{ color: 'var(--orange)', fontWeight: 600 }}>{fmt(Math.round(vat))} сум</span></div>}
          <div style={{ display: 'flex', gap: 40 }}><span style={{ color: 'var(--accent)', fontWeight: 700 }}>Всего:</span><span style={{ color: 'var(--accent)', fontWeight: 800, fontSize: 15 }}>{fmt(Math.round(total))} сум</span></div>
        </div>
      </div>

      {sectionTitle('Заключение')}
      <div className="form-group" style={{ marginBottom: 16 }}>
        <textarea className="input" value={form.conclusion} onChange={e => f('conclusion', e.target.value)} rows={3}
          style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 }} />
      </div>

      <button className="btn btn-primary" onClick={handleCreate} style={{ width: '100%', padding: 12 }}>
        <FileText size={16} /> Создать акт по шаблону
      </button>
    </div>
  )
}

function ContractForm({ onDirect, settings }) {
  const today = new Date().toISOString().slice(0, 10)
  const [form, setForm] = useState({
    number: 'ДУ-001', date: today, city: 'г. Ташкент',
    client: '', clientInn: '', clientAddress: '', clientBank: '', clientDirector: '',
    subject: '',
    amount: '',
    startDate: today, endDate: '',
  })
  const f = (k, v) => setForm(prev => ({ ...prev, [k]: v }))
  const inp = (label, key, ph) => (
    <div className="form-group" style={{ marginBottom: 0 }}>
      <label className="label">{label}</label>
      <input className="input" placeholder={ph || label} value={form[key]} onChange={e => f(key, e.target.value)} />
    </div>
  )

  const exec = settings.company || '(название исполнителя)'
  const execDir = settings.director || '(ФИО директора)'

  const defaultSections = [
    { title: '1. Предмет Договора', content: `1.1. В соответствии с настоящим Договором Исполнитель обязуется по заданию Заказчика оказать следующие услуги: ${form.subject || '(указать наименование услуг)'} (далее — Услуги), а Заказчик обязуется оплатить эти Услуги.\n1.2. В рамках оказания Услуг Исполнитель обязуется совершить следующие действия:\n- (указать конкретные действия и результаты)\n1.3. Услуги оказываются в месте нахождения Заказчика, если иное не согласовано Сторонами.` },
    { title: '2. Срок оказания услуг и срок действия Договора', content: `2.1. Срок начала оказания Услуг — ${form.startDate ? new Date(form.startDate + 'T00:00:00').toLocaleDateString('ru-RU') : '"__" ___ 20__ г.'}.\n2.2. Срок окончания оказания Услуг — ${form.endDate ? new Date(form.endDate + 'T00:00:00').toLocaleDateString('ru-RU') : '"__" ___ 20__ г.'}.\n2.3. Договор вступает в силу со дня заключения и действует до полного исполнения Сторонами своих обязательств.\n2.4. По соглашению Сторон срок оказания Услуг и действия Договора могут быть продлены путём составления дополнительного соглашения.` },
    { title: '3. Стоимость услуг и порядок расчётов', content: `3.1. Стоимость Услуг по настоящему Договору составляет ${form.amount || '___'} сум (включая все налоги).\n3.2. Оплата производится в течение 5 (пяти) банковских дней после подписания Акта выполненных работ.\n3.3. Оплата осуществляется путём перечисления денежных средств на расчётный счёт Исполнителя.` },
    { title: '4. Обязанности Сторон', content: `4.1. Исполнитель обязан:\n- оказать Услуги качественно и в срок;\n- информировать Заказчика о ходе оказания Услуг;\n- по завершении работ предоставить Акт выполненных работ.\n4.2. Заказчик обязан:\n- предоставить Исполнителю необходимую информацию и документацию;\n- принять результаты оказанных Услуг;\n- оплатить Услуги в установленный Договором срок.` },
    { title: '5. Ответственность Сторон', content: `5.1. За нарушение сроков оказания Услуг Исполнитель уплачивает Заказчику пеню в размере 0,1% от стоимости Услуг за каждый день просрочки, но не более 10% от суммы Договора.\n5.2. За нарушение сроков оплаты Заказчик уплачивает Исполнителю пеню в размере 0,1% от суммы задолженности за каждый день просрочки.\n5.3. Стороны освобождаются от ответственности за частичное или полное неисполнение обязательств вследствие обстоятельств непреодолимой силы (форс-мажор).` },
    { title: '6. Порядок разрешения споров', content: `6.1. Все споры и разногласия, возникающие из настоящего Договора, решаются путём переговоров.\n6.2. При недостижении согласия споры разрешаются в Экономическом суде по месту нахождения ответчика в порядке, установленном законодательством Республики Узбекистан.` },
    { title: '7. Заключительные положения', content: `7.1. Настоящий Договор составлен в двух экземплярах, имеющих одинаковую юридическую силу, по одному экземпляру для каждой из Сторон.\n7.2. Все изменения и дополнения к настоящему Договору действительны при условии их оформления в письменной форме и подписания обеими Сторонами.\n7.3. Во всём, что не предусмотрено настоящим Договором, Стороны руководствуются действующим законодательством Республики Узбекистан.` },
  ]

  const [sections, setSections] = useState(defaultSections)

  const updateSection = (i, field, val) => {
    setSections(prev => prev.map((s, idx) => idx === i ? { ...s, [field]: val } : s))
  }

  const addSection = () => {
    setSections(prev => [...prev, { title: `${prev.length + 1}. Новый раздел`, content: '' }])
  }

  const removeSection = (i) => {
    if (sections.length <= 1) return
    setSections(prev => prev.filter((_, idx) => idx !== i))
  }

  const fmtDate = (d) => {
    if (!d) return '"__" ___ 20__ г.'
    const dt = new Date(d + 'T00:00:00')
    return dt.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  const handleCreate = () => {
    const cl = form.client || '___'
    const clDir = form.clientDirector || '___'

    const preamble = `${form.city}, ${fmtDate(form.date)}\n\n${cl} (далее именуемое "Заказчик") в лице ${clDir}, действующего на основании Устава, с одной стороны, и ${exec} (далее именуемое "Исполнитель") в лице ${execDir}, действующего на основании Устава, с другой стороны, совместно именуемые "Стороны", заключили настоящий договор о нижеследующем:`

    onDirect({
      type: 'contract',
      title: `ДОГОВОР ВОЗМЕЗДНОГО ОКАЗАНИЯ УСЛУГ № ${form.number}`,
      date: fmtDate(form.date),
      fields: {},
      preamble,
      sections: sections.filter(s => s.content.trim()),
      footer: `Договор составлен в двух экземплярах, по одному для каждой Стороны.`,
    })
  }

  const sectionTitle = (text) => (
    <p style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700, marginBottom: 4, marginTop: 16, textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>{text}</p>
  )

  return (
    <div>
      {sectionTitle('Реквизиты договора')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12, marginBottom: 12 }}>
        {inp('Номер', 'number', 'ДУ-001')}
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Дата</label><input className="input" type="date" value={form.date} onChange={e => f('date', e.target.value)} /></div>
        {inp('Город', 'city', 'г. Ташкент')}
        {inp('Предмет (кратко)', 'subject', 'Разработка ПО')}
        {inp('Сумма (сум)', 'amount', '10 000 000')}
      </div>

      {sectionTitle('Данные заказчика')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: 12, marginBottom: 12 }}>
        {inp('Организация', 'client', 'ООО "Пример"')}
        {inp('Директор', 'clientDirector', 'Иванов И.И.')}
        {inp('ИНН', 'clientInn', '123456789')}
        {inp('Адрес', 'clientAddress', 'г. Ташкент, ул. ...')}
        {inp('Банк, р/с, МФО', 'clientBank', 'р/с ..., Банк ...')}
      </div>

      {sectionTitle('Сроки')}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 12, marginBottom: 12 }}>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Начало</label><input className="input" type="date" value={form.startDate} onChange={e => f('startDate', e.target.value)} /></div>
        <div className="form-group" style={{ marginBottom: 0 }}><label className="label">Окончание</label><input className="input" type="date" value={form.endDate} onChange={e => f('endDate', e.target.value)} /></div>
      </div>

      {sectionTitle('Разделы договора (редактируемый шаблон)')}
      <div className="alert alert-info" style={{ marginBottom: 16, fontSize: 12 }}>
        Ниже — готовый шаблон договора. Вы можете редактировать текст каждого раздела, добавлять новые или удалять ненужные.
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {sections.map((sec, i) => (
          <div key={i} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 16 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <input className="input" value={sec.title} onChange={e => updateSection(i, 'title', e.target.value)}
                style={{ fontWeight: 700, fontSize: 13, flex: 1 }} />
              {sections.length > 1 && (
                <button onClick={() => removeSection(i)} className="btn-icon" style={{ color: 'var(--red)', flexShrink: 0 }}>
                  <Trash2 size={14} />
                </button>
              )}
            </div>
            <textarea className="input" value={sec.content} onChange={e => updateSection(i, 'content', e.target.value)}
              rows={Math.max(4, sec.content.split('\n').length + 1)}
              style={{ resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.7, fontSize: 13 }} />
          </div>
        ))}
      </div>
      <button onClick={addSection} className="btn btn-ghost btn-sm" style={{ marginTop: 12 }}>
        <Plus size={14} /> Добавить раздел
      </button>

      <div style={{ marginTop: 20 }}>
        <button className="btn btn-primary" onClick={handleCreate} style={{ width: '100%', padding: 12 }}>
          <FileSignature size={16} /> Создать договор по шаблону
        </button>
      </div>
    </div>
  )
}

function PayslipForm({ onGenerate, loading }) {
  const [form, setForm] = useState({})
  const fields = ['ФИО сотрудника', 'ПИНФЛ', 'Должность', 'Оклад (сум)', 'Премия (сум)', 'Отработано дней', 'Месяц/год']
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14, marginBottom: 16 }}>
        {fields.map(f => (
          <div key={f} className="form-group" style={{ marginBottom: 0 }}>
            <label className="label">{f}</label>
            <input className="input" placeholder={f} value={form[f] || ''} onChange={e => setForm(fm => ({ ...fm, [f]: e.target.value }))} />
          </div>
        ))}
      </div>
      <button className="btn btn-primary" onClick={() => onGenerate({ docType: 'payslip', fields: form })} disabled={loading} style={{ width: '100%', padding: 12 }}>
        {loading ? 'Генерация...' : <><Sparkles size={16} /> Сгенерировать через ИИ</>}
      </button>
    </div>
  )
}

async function callAI(payload, settings) {
  const company = settings?.company || 'Ваша компания'
  const inn = settings?.inn || '—'
  const director = settings?.director || '—'
  let prompt
  if (payload.items) {
    prompt = `Создай документ "${payload.docType}" для компании "${company}" (ИНН: ${inn}, Директор: ${director}).\nРеквизиты: ${JSON.stringify(payload.fields)}\nПозиции: ${JSON.stringify(payload.items)}\nИтого: ${payload.subtotal} сум, НДС: ${payload.vat} сум, ИТОГО: ${payload.total} сум.\nВерни строго в формате [DOCUMENT]...[/DOCUMENT] с полным JSON включая поле items.`
  } else {
    prompt = `Создай документ "${payload.docType}" для компании "${company}" (ИНН: ${inn}, Директор: ${director}).\nДанные: ${JSON.stringify(payload.fields)}\nВерни строго в формате [DOCUMENT]...[/DOCUMENT] с валидным JSON.`
  }
  const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', text: prompt }] }) })
  const data = await res.json()
  if (data.error) throw new Error(data.error)
  return data.text
}

function parseDoc(text) {
  const m = text.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
  if (m) { try { return { type: 'document', data: JSON.parse(m[1].trim()) } } catch {} }
  return { type: 'text', data: text }
}

const DOC_TYPES = [
  { icon: FileText, key: 'invoice', label: 'Счёт-фактура', itemMode: 'invoice', desc: 'Таблица товаров/услуг' },
  { icon: CheckCircle, key: 'act', label: 'Акт выполненных работ', itemMode: 'act', desc: 'Таблица выполненных работ' },
  { icon: Package, key: 'waybill', label: 'Накладная', itemMode: 'waybill', desc: 'Таблица товаров' },
  { icon: FileSignature, key: 'contract', label: 'Договор услуг', itemMode: 'contract', desc: 'Детальная форма с условиями' },
  { icon: Banknote, key: 'payslip', label: 'Расчётный лист', itemMode: 'payslip', desc: 'Расчёт зарплаты' },
]

function CreateDocumentView({ docType, onClose, onCreated }) {
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [settings, setSettings] = useState({})

  useEffect(() => {
    supabase.from('settings').select('*').limit(1).maybeSingle().then(({ data }) => { if (data) setSettings(data) })
  }, [])

  const handleGenerate = async (payload) => {
    setLoading(true); setError(''); setPreview(null)
    try {
      const raw = await callAI(payload, settings)
      const parsed = parseDoc(raw)
      if (parsed.type === 'document') {
        setPreview(parsed.data)
        const amount = parseFloat(parsed.data.total || parsed.data.subtotal || 0)
        const name = parsed.data.title || docType.label
        await supabase.from('documents').insert({ type: docType.label, name, amount, content: raw, date: new Date().toISOString().slice(0, 10) })
        toast('Документ сохранён')
        onCreated?.()
      } else {
        setError('ИИ не вернул документ в нужном формате. Попробуйте ещё раз.')
        toast('Ошибка формата', 'error')
      }
    } catch (e) { setError(e.message); toast('Ошибка генерации', 'error') }
    finally { setLoading(false) }
  }

  const handleDirect = async (docObj) => {
    setError(''); setPreview(null)
    try {
      setPreview(docObj)
      const amount = parseFloat(docObj.total || docObj.subtotal || 0)
      const name = docObj.title || docType.label
      const content = `[DOCUMENT]${JSON.stringify(docObj)}[/DOCUMENT]`
      await supabase.from('documents').insert({ type: docType.label, name, amount, content, date: new Date().toISOString().slice(0, 10) })
      toast('Документ создан и сохранён')
      onCreated?.()
    } catch (e) { setError(e.message); toast('Ошибка сохранения', 'error') }
  }

  const DocIcon = docType.icon
  const isTemplate = docType.itemMode === 'contract' || docType.itemMode === 'act'

  return (
    <div className="fade-up" style={{ padding: '24px 28px', maxWidth: 1000, margin: '0 auto' }}>
      <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ marginBottom: 20 }}><ArrowLeft size={14} /> Назад к списку</button>
      <div className="page-header">
        <h1 className="page-title"><DocIcon /> Создание: {docType.label}</h1>
        <p className="page-subtitle">{isTemplate ? 'Заполните данные и отредактируйте шаблон' : 'Заполните данные, ИИ сгенерирует документ'}</p>
      </div>
      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        {docType.itemMode === 'invoice' && <InvoiceForm onGenerate={handleGenerate} loading={loading} settings={settings} />}
        {docType.itemMode === 'waybill' && <WaybillForm onGenerate={handleGenerate} loading={loading} settings={settings} />}
        {docType.itemMode === 'act' && <ActForm onDirect={handleDirect} settings={settings} />}
        {docType.itemMode === 'contract' && <ContractForm onDirect={handleDirect} settings={settings} />}
        {docType.itemMode === 'payslip' && <PayslipForm onGenerate={handleGenerate} loading={loading} />}
      </div>
      {error && <div className="alert alert-warning" style={{ marginBottom: 24 }}>{error}</div>}
      {preview && (
        <div className="card fade-up" style={{ padding: 24 }}>
          <h3 style={{ fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><FileText size={18} /> Предпросмотр</h3>
          <DocumentCard doc={preview} />
        </div>
      )}
    </div>
  )
}

function FullScreenView({ doc, onClose }) {
  const parsed = (() => {
    if (!doc.content) return null
    const m = doc.content.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
    if (m) { try { return JSON.parse(m[1].trim()) } catch {} }
    return null
  })()
  return (
    <div className="fade-up" style={{ padding: '24px 28px', maxWidth: 1000, margin: '0 auto' }}>
      <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ marginBottom: 20 }}><ArrowLeft size={14} /> Назад к списку</button>
      <div className="card" style={{ padding: 30 }}>
        <h3 style={{ fontWeight: 700, marginBottom: 20 }}>{doc.name}</h3>
        {parsed ? <DocumentCard doc={parsed} /> : (
          <div className="markdown-body" style={{ background: '#fff', color: '#000', borderRadius: 'var(--radius-sm)', padding: '40px 50px', fontSize: 13 }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{doc.content || '(нет содержимого)'}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}

export default function DocumentsPage() {
  const toast = useToast()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeModal, setActiveModal] = useState(null)
  const [viewDoc, setViewDoc] = useState(null)
  const [filterType, setFilterType] = useState('all')

  const fetchDocs = async () => {
    setLoading(true)
    const { data } = await supabase.from('documents').select('*').order('created_at', { ascending: false }).limit(50)
    setDocs(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchDocs() }, [])

  const deleteDoc = async (id) => {
    if (!confirm('Удалить документ?')) return
    await supabase.from('documents').delete().eq('id', id)
    toast('Документ удалён')
    fetchDocs()
  }

  const filteredDocs = filterType === 'all' ? docs : docs.filter(d => d.type === filterType)
  const docTypeLabels = [...new Set(docs.map(d => d.type))].filter(Boolean)

  if (activeModal) return <CreateDocumentView docType={activeModal} onClose={() => setActiveModal(null)} onCreated={fetchDocs} />
  if (viewDoc) return <FullScreenView doc={viewDoc} onClose={() => setViewDoc(null)} />

  return (
    <div style={{ padding: '24px 28px' }}>
      <div className="page-header">
        <h1 className="page-title"><FileText /> Документы</h1>
        <p className="page-subtitle">Создавайте бухгалтерские документы через ИИ</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24 }}>
        <div>
          <p style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Создать документ</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {DOC_TYPES.map(t => (
              <button key={t.key} onClick={() => setActiveModal(t)} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '13px 16px', background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--text)', textAlign: 'left',
                fontFamily: 'inherit', transition: 'var(--transition)', width: '100%',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.background = 'var(--accent-glow)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)' }}
              >
                <t.icon size={20} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{t.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                    {t.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <p style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Filter size={12} /> История документов
            </p>
            <div style={{ display: 'flex', gap: 6 }}>
              <select className="input" style={{ height: 32, padding: '0 10px', width: 'auto', fontSize: 13 }}
                value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="all">Все типы</option>
                {docTypeLabels.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <button className="btn-icon btn-sm" onClick={fetchDocs}><RefreshCw size={14} /></button>
            </div>
          </div>

          <div className="card table-wrap">
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Загрузка...</div>
            ) : filteredDocs.length === 0 ? (
              <div className="empty-state">
                <FolderOpen size={48} />
                <h3>Документов нет</h3>
                <p>Создайте первый документ слева</p>
              </div>
            ) : (
              <table>
                <thead>
                  <tr><th>Тип</th><th>Название</th><th>Дата</th><th>Сумма</th><th>Действия</th></tr>
                </thead>
                <tbody>
                  {filteredDocs.map(d => (
                    <tr key={d.id}>
                      <td><span className="badge badge-blue" style={{ fontSize: 11 }}>{d.type}</span></td>
                      <td style={{ color: 'var(--text)', maxWidth: 240 }}>{d.name}</td>
                      <td style={{ color: 'var(--muted)', fontSize: 13 }}>{d.date}</td>
                      <td style={{ color: 'var(--green)', fontWeight: 600 }}>{Number(d.amount || 0).toLocaleString('ru-RU')}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-icon" onClick={() => setViewDoc(d)}><Eye size={14} /></button>
                          <button className="btn-icon" onClick={() => deleteDoc(d.id)} style={{ color: 'var(--red)' }}><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
