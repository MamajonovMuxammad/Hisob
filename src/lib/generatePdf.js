import html2pdf from 'html2pdf.js'

const fmt = n => Number(n || 0).toLocaleString('ru-RU')

const PDF_STYLES = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
    color: #1a1a1a;
    font-size: 12px;
    line-height: 1.5;
    padding: 0;
  }
  .doc-wrapper {
    padding: 40px 36px;
  }
  .doc-header {
    text-align: center;
    margin-bottom: 28px;
    padding-bottom: 16px;
    border-bottom: 2px solid #1a1a1a;
  }
  .doc-title {
    font-size: 18px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 4px;
  }
  .doc-date {
    font-size: 12px;
    color: #555;
  }
  .fields-table {
    width: 100%;
    margin-bottom: 20px;
    border-collapse: collapse;
    page-break-inside: avoid;
  }
  .fields-table td {
    padding: 6px 10px;
    font-size: 12px;
    border-bottom: 1px solid #e0e0e0;
    vertical-align: top;
  }
  .fields-table td:first-child {
    color: #555;
    font-weight: 600;
    width: 40%;
    white-space: nowrap;
  }
  .fields-table td:last-child {
    text-align: right;
  }
  .items-table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 20px;
    page-break-inside: avoid;
  }
  .items-table th {
    background: #f5f5f5;
    font-weight: 700;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.3px;
    padding: 8px 8px;
    border: 1px solid #ccc;
    text-align: left;
    white-space: nowrap;
  }
  .items-table td {
    padding: 7px 8px;
    border: 1px solid #ddd;
    font-size: 12px;
    vertical-align: top;
  }
  .items-table tr:nth-child(even) td {
    background: #fafafa;
  }
  .items-table .num-cell {
    text-align: center;
    color: #888;
    width: 30px;
  }
  .items-table .money-cell {
    text-align: right;
    font-weight: 600;
    white-space: nowrap;
  }
  .totals-section {
    margin-top: 16px;
    margin-bottom: 24px;
    page-break-inside: avoid;
  }
  .total-row {
    display: flex;
    justify-content: space-between;
    padding: 6px 10px;
    border-bottom: 1px solid #eee;
  }
  .total-row.grand {
    border-top: 2px solid #1a1a1a;
    border-bottom: 2px solid #1a1a1a;
    font-size: 14px;
    font-weight: 800;
    padding: 10px;
    margin-top: 8px;
    background: #f5f5f5;
  }
  .total-label { color: #555; }
  .total-value { font-weight: 600; }
  .total-row.grand .total-label,
  .total-row.grand .total-value { color: #1a1a1a; }
  .words-row {
    font-style: italic;
    color: #555;
    font-size: 11px;
    margin-top: 6px;
    padding-left: 10px;
  }
  .footer-text {
    color: #555;
    font-style: italic;
    font-size: 11px;
    padding-top: 12px;
    border-top: 1px solid #ddd;
    margin-bottom: 20px;
  }
  .signatures {
    display: flex;
    justify-content: space-between;
    margin-top: 40px;
    page-break-inside: avoid;
  }
  .sig-block {
    text-align: center;
    width: 45%;
  }
  .sig-line {
    border-bottom: 1px solid #1a1a1a;
    height: 40px;
    margin-bottom: 4px;
  }
  .sig-label {
    font-size: 10px;
    color: #888;
  }
  .stamp-note {
    text-align: center;
    margin-top: 30px;
    font-size: 10px;
    color: #aaa;
  }
  .preamble-text {
    font-size: 12px;
    line-height: 1.7;
    color: #333;
    margin-bottom: 24px;
    white-space: pre-wrap;
    text-align: justify;
  }
  .section-block {
    margin-bottom: 18px;
    page-break-inside: avoid;
  }
  .section-title {
    font-size: 13px;
    font-weight: 800;
    text-transform: uppercase;
    margin-bottom: 8px;
    padding-bottom: 4px;
    border-bottom: 1px solid #ddd;
    color: #1a1a1a;
  }
  .section-content {
    font-size: 12px;
    line-height: 1.7;
    white-space: pre-wrap;
    color: #333;
  }
`

function buildDocumentHtml(doc) {
  const isPayroll = doc.type === 'payroll'
  const hasItems = doc.items?.length > 0

  let html = `<div class="doc-wrapper">`

  // Header
  html += `<div class="doc-header">`
  html += `<div class="doc-title">${escHtml(doc.title || 'Документ')}</div>`
  if (doc.date) html += `<div class="doc-date">${escHtml(doc.date)}</div>`
  html += `</div>`

  // Preamble
  if (doc.preamble) {
    html += `<div class="preamble-text">${escHtml(doc.preamble)}</div>`
  }

  // Fields
  if (doc.fields && Object.keys(doc.fields).length > 0) {
    html += `<table class="fields-table">`
    for (const [k, v] of Object.entries(doc.fields)) {
      html += `<tr><td>${escHtml(k)}</td><td>${escHtml(v)}</td></tr>`
    }
    html += `</table>`
  }

  // Sections (for contracts)
  if (doc.sections?.length > 0) {
    for (const sec of doc.sections) {
      html += `<div class="section-block">`
      html += `<div class="section-title">${escHtml(sec.title)}</div>`
      html += `<div class="section-content">${escHtml(sec.content)}</div>`
      html += `</div>`
    }
  }

  // Items table
  if (hasItems) {
    html += `<table class="items-table">`
    if (isPayroll) {
      html += `<thead><tr>`
      for (const h of ['№', 'ФИО', 'Должность', 'Оклад', 'Дни', 'Премия', 'НДФЛ', 'ИНПС', 'На руки']) {
        html += `<th>${h}</th>`
      }
      html += `</tr></thead><tbody>`
      for (const it of doc.items) {
        html += `<tr>`
        html += `<td class="num-cell">${it.num}</td>`
        html += `<td><strong>${escHtml(it.name)}</strong></td>`
        html += `<td>${escHtml(it.position || '—')}</td>`
        html += `<td class="money-cell">${fmt(it.salary)}</td>`
        html += `<td style="text-align:center">${it.days}</td>`
        html += `<td class="money-cell">${fmt(it.bonus || 0)}</td>`
        html += `<td class="money-cell" style="color:#c0392b">${fmt(it.ndfl)}</td>`
        html += `<td class="money-cell" style="color:#e67e22">${fmt(it.inps)}</td>`
        html += `<td class="money-cell" style="color:#27ae60"><strong>${fmt(it.net)}</strong></td>`
        html += `</tr>`
      }
      html += `</tbody></table>`
    } else {
      html += `<thead><tr>`
      for (const h of ['№', 'Наименование', 'Ед.', 'Кол-во', 'Цена', 'Сумма']) {
        html += `<th>${h}</th>`
      }
      html += `</tr></thead><tbody>`
      for (const it of doc.items) {
        html += `<tr>`
        html += `<td class="num-cell">${it.num}</td>`
        html += `<td>${escHtml(it.name)}</td>`
        html += `<td style="text-align:center">${escHtml(it.unit || 'шт')}</td>`
        html += `<td style="text-align:center">${it.qty}</td>`
        html += `<td class="money-cell">${fmt(it.price)}</td>`
        html += `<td class="money-cell"><strong>${fmt(it.total)}</strong></td>`
        html += `</tr>`
      }
      html += `</tbody></table>`
    }
  }

  // Totals
  html += `<div class="totals-section">`
  if (isPayroll) {
    if (doc.totalGross) html += totalRow('Итого начислено (брутто)', `${fmt(doc.totalGross)} сум`)
    if (doc.totalTax) html += totalRow('Итого налогов (НДФЛ+ИНПС)', `${fmt(doc.totalTax)} сум`)
    if (doc.totalNet) html += totalRow('Итого к выплате (нетто)', `${fmt(doc.totalNet)} сум`, true)
  } else if (hasItems) {
    if (doc.subtotal) html += totalRow('Итого', `${fmt(doc.subtotal)} сум`)
    if (doc.vat && doc.vat !== '0') html += totalRow('НДС 12%', `${fmt(doc.vat)} сум`)
    if (doc.total) html += totalRow('ИТОГО К ОПЛАТЕ', `${fmt(doc.total)} сум`, true)
    if (doc.totalWords) html += `<div class="words-row">Прописью: ${escHtml(doc.totalWords)}</div>`
  }
  html += `</div>`

  // Footer
  if (doc.footer) {
    html += `<div class="footer-text">${escHtml(doc.footer)}</div>`
  }

  // Signatures
  const isContract = doc.type === 'contract'
  const isAct = doc.type === 'act'
  html += `<div class="signatures">`
  html += `<div class="sig-block"><div class="sig-line"></div><div class="sig-label">${isContract || isAct ? 'Заказчик' : 'Подпись / Печать (поставщик)'}</div></div>`
  html += `<div class="sig-block"><div class="sig-line"></div><div class="sig-label">${isContract || isAct ? 'Исполнитель' : 'Подпись / Печать (получатель)'}</div></div>`
  html += `</div>`

  html += `<div class="stamp-note">Документ сформирован в Hisob.AI</div>`
  html += `</div>`

  return html
}

function totalRow(label, value, grand = false) {
  return `<div class="total-row${grand ? ' grand' : ''}"><span class="total-label">${escHtml(label)}</span><span class="total-value">${escHtml(value)}</span></div>`
}

function escHtml(str) {
  if (str == null) return ''
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function downloadDocumentPdf(doc) {
  const html = buildDocumentHtml(doc)
  const wrapper = document.createElement('div')
  wrapper.innerHTML = `<style>${PDF_STYLES}</style>${html}`
  document.body.appendChild(wrapper)

  const filename = `${doc.title || doc.type || 'document'}_${new Date().toISOString().slice(0, 10)}.pdf`
    .replace(/[<>:"/\\|?*]/g, '_')

  html2pdf()
    .set({
      margin: [8, 6, 8, 6],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        letterRendering: true,
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait',
      },
      pagebreak: {
        mode: ['avoid-all', 'css', 'legacy'],
        avoid: ['.items-table', '.totals-section', '.signatures', '.fields-table'],
      },
    })
    .from(wrapper)
    .save()
    .then(() => {
      document.body.removeChild(wrapper)
    })
    .catch(() => {
      document.body.removeChild(wrapper)
    })
}

export function downloadHtmlAsPdf(element, filename = 'document.pdf') {
  const clone = element.cloneNode(true)

  Object.assign(clone.style, {
    background: '#fff',
    color: '#1a1a1a',
    padding: '36px',
    borderRadius: '0',
    fontSize: '12px',
    maxHeight: 'none',
    overflow: 'visible',
    lineHeight: '1.6',
    fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  })

  clone.querySelectorAll('th, td').forEach(td => {
    td.style.border = '1px solid #ccc'
    td.style.padding = '8px'
    td.style.color = '#1a1a1a'
  })
  clone.querySelectorAll('th').forEach(th => {
    th.style.background = '#f5f5f5'
    th.style.fontWeight = '700'
  })
  clone.querySelectorAll('h1, h2, h3, h4, strong').forEach(h => {
    h.style.color = '#1a1a1a'
  })
  clone.querySelectorAll('table').forEach(t => {
    t.style.pageBreakInside = 'avoid'
    t.style.width = '100%'
    t.style.borderCollapse = 'collapse'
  })

  html2pdf()
    .set({
      margin: [10, 8, 10, 8],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    })
    .from(clone)
    .save()
}
