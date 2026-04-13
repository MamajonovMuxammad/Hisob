import { useState } from 'react'
import { Download, Copy, CheckCircle, Loader } from 'lucide-react'
import { downloadDocumentPdf } from '../lib/generatePdf'

const fmt = n => Number(n || 0).toLocaleString('ru-RU')

export default function DocumentCard({ doc }) {
  const isPayroll = doc.type === 'payroll'
  const hasItems = doc.items?.length > 0
  const [downloading, setDownloading] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleDownloadPdf = () => {
    setDownloading(true)
    try {
      downloadDocumentPdf(doc)
    } finally {
      setTimeout(() => setDownloading(false), 2000)
    }
  }

  const handleCopy = () => {
    const text = buildPlainText(doc)
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const thStyle = {
    padding: '8px 10px', fontSize: 12, color: 'var(--muted)', fontWeight: 600,
    borderBottom: '1px solid var(--border)', textAlign: 'left', whiteSpace: 'nowrap',
    background: 'var(--bg-dark)',
  }
  const tdStyle = {
    padding: '8px 10px', fontSize: 13, borderBottom: '1px solid var(--border-light)',
    color: 'var(--text)',
  }

  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', padding: 20, width: '100%', maxWidth: 640, color: 'var(--text)',
    }}>
      <div style={{ marginBottom: 14, borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
        <h3 style={{ margin: 0, color: 'var(--accent)', fontSize: 17 }}>{doc.title}</h3>
        {doc.date && <p style={{ margin: '4px 0 0', color: 'var(--muted)', fontSize: 13 }}>{doc.date}</p>}
      </div>

      {doc.preamble && (
        <div style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7, marginBottom: 14, whiteSpace: 'pre-wrap' }}>
          {doc.preamble}
        </div>
      )}

      {Object.keys(doc.fields || {}).length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
          {Object.entries(doc.fields).map(([k, v], i, arr) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between',
              borderBottom: i === arr.length - 1 ? 'none' : '1px solid var(--border-light)',
              paddingBottom: 6,
            }}>
              <span style={{ color: 'var(--muted)', fontSize: 13, flex: 1 }}>{k}</span>
              <span style={{ color: 'var(--text)', fontSize: 13, fontWeight: 500, textAlign: 'right', flex: 1 }}>{v}</span>
            </div>
          ))}
        </div>
      )}

      {doc.sections?.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 14 }}>
          {doc.sections.map((sec, i) => (
            <div key={i}>
              <h4 style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 6, paddingBottom: 4, borderBottom: '1px solid var(--border)' }}>
                {sec.title}
              </h4>
              <div style={{ fontSize: 13, color: 'var(--text)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                {sec.content}
              </div>
            </div>
          ))}
        </div>
      )}

      {hasItems && (
        <div style={{ overflowX: 'auto', marginBottom: 14, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
          {isPayroll ? (
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
              <thead><tr>{['№','ФИО','Должность','Оклад','Дни','Премия','НДФЛ','ИНПС','На руки'].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>
                {doc.items.map((it, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                    <td style={tdStyle}>{it.num}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{it.name}</td>
                    <td style={{ ...tdStyle, color: 'var(--muted)' }}>{it.position}</td>
                    <td style={tdStyle}>{fmt(it.salary)}</td>
                    <td style={tdStyle}>{it.days}</td>
                    <td style={{ ...tdStyle, color: 'var(--green)' }}>{fmt(it.bonus || 0)}</td>
                    <td style={{ ...tdStyle, color: 'var(--red)' }}>{fmt(it.ndfl)}</td>
                    <td style={{ ...tdStyle, color: 'var(--orange)' }}>{fmt(it.inps)}</td>
                    <td style={{ ...tdStyle, color: 'var(--green)', fontWeight: 700 }}>{fmt(it.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 460 }}>
              <thead><tr>{['№','Наименование','Ед.','Кол-во','Цена','Сумма'].map(h => <th key={h} style={thStyle}>{h}</th>)}</tr></thead>
              <tbody>
                {doc.items.map((it, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)' }}>
                    <td style={{ ...tdStyle, color: 'var(--muted)' }}>{it.num}</td>
                    <td style={{ ...tdStyle, fontWeight: 500 }}>{it.name}</td>
                    <td style={{ ...tdStyle, color: 'var(--muted)' }}>{it.unit}</td>
                    <td style={tdStyle}>{it.qty}</td>
                    <td style={tdStyle}>{fmt(it.price)}</td>
                    <td style={{ ...tdStyle, color: '#7cb3ff', fontWeight: 600 }}>{fmt(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
        {isPayroll ? (
          <>
            {doc.totalGross && <TotalRow label="Итого начислено (брутто)" val={`${fmt(doc.totalGross)} сум`} />}
            {doc.totalTax && <TotalRow label="Итого налогов (НДФЛ+ИНПС)" val={`${fmt(doc.totalTax)} сум`} color="var(--red)" />}
            {doc.totalNet && <TotalRow label="Итого к выплате (нетто)" val={`${fmt(doc.totalNet)} сум`} bold color="var(--green)" />}
          </>
        ) : hasItems && (
          <>
            {doc.subtotal && <TotalRow label="Итого" val={`${fmt(doc.subtotal)} сум`} />}
            {doc.vat && doc.vat !== '0' && <TotalRow label="НДС 12%" val={`${fmt(doc.vat)} сум`} color="var(--orange)" />}
            {doc.total && <TotalRow label="ИТОГО К ОПЛАТЕ" val={`${fmt(doc.total)} сум`} bold color="var(--accent)" />}
            {doc.totalWords && (
              <div style={{ fontSize: 12, color: 'var(--muted)', fontStyle: 'italic', paddingLeft: 4 }}>
                Прописью: {doc.totalWords}
              </div>
            )}
          </>
        )}
      </div>

      {doc.footer && (
        <div style={{ color: 'var(--muted)', fontSize: 12, fontStyle: 'italic', borderTop: '1px solid var(--border)', paddingTop: 10, marginBottom: 14 }}>
          {doc.footer}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10 }}>
        <button onClick={handleDownloadPdf} disabled={downloading}
          className="btn btn-primary" style={{ flex: 1, fontSize: 13 }}>
          {downloading ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Генерация...</> : <><Download size={14} /> Скачать PDF</>}
        </button>
        <button onClick={handleCopy}
          className="btn btn-ghost" style={{ flex: 1, fontSize: 13 }}>
          {copied ? <><CheckCircle size={14} /> Скопировано</> : <><Copy size={14} /> Копировать</>}
        </button>
      </div>
    </div>
  )
}

function TotalRow({ label, val, bold, color }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 4px' }}>
      <span style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</span>
      <span style={{ fontSize: bold ? 15 : 13, fontWeight: bold ? 800 : 600, color: color || 'var(--text)' }}>{val}</span>
    </div>
  )
}

function buildPlainText(doc) {
  let t = `${doc.title}\n`
  if (doc.date) t += `Дата: ${doc.date}\n`
  t += '\n'
  if (doc.preamble) t += `${doc.preamble}\n\n`
  for (const [k, v] of Object.entries(doc.fields || {})) t += `${k}: ${v}\n`
  if (doc.sections?.length) {
    t += '\n'
    for (const sec of doc.sections) {
      t += `${sec.title}\n${sec.content}\n\n`
    }
  }
  if (doc.items?.length) {
    t += '\n'
    if (doc.type === 'payroll') {
      t += '№ | ФИО | Должность | Оклад | Дни | Премия | НДФЛ | ИНПС | На руки\n---\n'
      doc.items.forEach(it => t += `${it.num} | ${it.name} | ${it.position} | ${it.salary} | ${it.days} | ${it.bonus || 0} | ${it.ndfl} | ${it.inps} | ${it.net}\n`)
      t += '\n'
      if (doc.totalGross) t += `Итого (брутто): ${fmt(doc.totalGross)} сум\n`
      if (doc.totalTax) t += `Итого налогов: ${fmt(doc.totalTax)} сум\n`
      if (doc.totalNet) t += `Итого (нетто): ${fmt(doc.totalNet)} сум\n`
    } else {
      t += '№ | Наименование | Ед. | Кол-во | Цена | Сумма\n---\n'
      doc.items.forEach(it => t += `${it.num} | ${it.name} | ${it.unit} | ${it.qty} | ${it.price} | ${it.total}\n`)
      t += '\n'
      if (doc.subtotal) t += `Итого: ${fmt(doc.subtotal)} сум\n`
      if (doc.vat && doc.vat !== '0') t += `НДС 12%: ${fmt(doc.vat)} сум\n`
      if (doc.total) t += `ИТОГО К ОПЛАТЕ: ${fmt(doc.total)} сум\n`
      if (doc.totalWords) t += `Прописью: ${doc.totalWords}\n`
    }
  }
  if (doc.footer) t += `\n${doc.footer}\n`
  return t
}
