import { useState, useEffect, useRef, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { supabase } from '../lib/supabase'
import DocumentCard from '../components/DocumentCard'
import { useToast } from '../components/Toast'
import {
  Bot, User, Plus, Trash2, PanelLeftClose, PanelLeftOpen,
  Paperclip, Send, FileText, Image, Download, MessageSquare,
  FileUp, Sparkles,
} from 'lucide-react'

const DEFAULT_MSG = {
  role: 'ai',
  text: 'Ассалому алейкум! Я ваш ИИ-бухгалтер для Узбекистана.\nПомогу с налогами, документами и учётом.\n\n**Новое:** Вы можете прикрепить скриншот или документ — я его проанализирую!',
}

const HINTS = [
  { icon: FileText, text: 'Выставить счёт' },
  { icon: Sparkles, text: 'Составить акт' },
  { icon: MessageSquare, text: 'Рассчитать налог' },
  { icon: FileUp, text: 'Рассчитать зарплату' },
  { icon: FileText, text: 'Составить договор' },
]

const ALLOWED_MIME = [
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
  'application/pdf', 'text/plain',
]
const MAX_FILE_SIZE = 10 * 1024 * 1024

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function parseAIResponse(text) {
  const result = { type: 'text', data: text, actions: [], plainText: text }
  const docMatch = text.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
  if (docMatch) {
    try {
      result.type = 'document'
      result.data = JSON.parse(docMatch[1].trim())
    } catch {}
  }
  const actMatch = text.match(/\[ACTIONS\]([\s\S]*?)\[\/ACTIONS\]/)
  if (actMatch) {
    try { result.actions = JSON.parse(actMatch[1].trim()) } catch {}
  }
  result.plainText = text
    .replace(/\[DOCUMENT\][\s\S]*?\[\/DOCUMENT\]/g, '')
    .replace(/\[ACTIONS\][\s\S]*?\[\/ACTIONS\]/g, '')
    .trim()
  return result
}

function FileChip({ file, onRemove, compact }) {
  const isImage = file.type.startsWith('image/')
  const [thumb, setThumb] = useState(null)

  useEffect(() => {
    if (isImage) {
      const url = URL.createObjectURL(file)
      setThumb(url)
      return () => URL.revokeObjectURL(url)
    }
  }, [file, isImage])

  if (compact) {
    return isImage && thumb ? (
      <img src={thumb} alt={file.name}
        style={{ maxWidth: 240, maxHeight: 160, borderRadius: 'var(--radius-md)', objectFit: 'cover', display: 'block' }} />
    ) : (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8,
        background: 'rgba(255,255,255,0.06)', borderRadius: 'var(--radius-sm)', padding: '6px 10px',
        fontSize: 13,
      }}>
        {file.type === 'application/pdf' ? <FileText size={14} /> : <FileText size={14} />} {file.name}
      </div>
    )
  }

  return (
    <div style={{
      position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6,
      background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
      padding: isImage ? 4 : '6px 10px', overflow: 'hidden',
    }}>
      {isImage && thumb ? (
        <img src={thumb} alt={file.name} style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 7 }} />
      ) : (
        <>
          <FileText size={18} style={{ color: 'var(--accent)' }} />
          <span style={{ fontSize: 12, color: 'var(--text)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {file.name}
          </span>
        </>
      )}
      {onRemove && (
        <button onClick={onRemove} style={{
          position: 'absolute', top: -4, right: -4,
          width: 20, height: 20, borderRadius: '50%',
          background: 'var(--red)', border: 'none', cursor: 'pointer',
          color: '#fff', fontSize: 11, lineHeight: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 700,
        }}>✕</button>
      )}
    </div>
  )
}

function Message({ msg, onAction }) {
  const isAi = msg.role === 'ai'
  const parsed = isAi ? parseAIResponse(msg.text) : { type: 'text', plainText: msg.text, actions: [] }
  const ref = useRef(null)

  return (
    <div className="fade-up" style={{
      display: 'flex', gap: 10,
      flexDirection: isAi ? 'row' : 'row-reverse',
      maxWidth: '100%',
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 'var(--radius-md)', flexShrink: 0,
        background: isAi ? 'var(--gradient-primary)' : 'linear-gradient(135deg, var(--purple-dim), var(--purple))',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {isAi ? <Bot size={18} color="#fff" /> : <User size={16} color="#fff" />}
      </div>

      <div style={{ maxWidth: '78%', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {msg.files?.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {msg.files.map((f, i) => <FileChip key={i} file={f} compact />)}
          </div>
        )}

        {(parsed.plainText || parsed.type === 'document') && (
          <div ref={ref} style={{
            background: isAi ? 'var(--bg-card)' : 'var(--gradient-primary)',
            border: `1px solid ${isAi ? 'var(--border)' : 'transparent'}`,
            borderRadius: isAi ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
            padding: '14px 18px',
          }}>
            {parsed.type === 'document' && <DocumentCard doc={parsed.data} />}

            {parsed.plainText && (
              <div className="markdown-body" style={{ fontSize: 14, lineHeight: 1.7 }}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{parsed.plainText}</ReactMarkdown>
              </div>
            )}

            {isAi && parsed.plainText && (
              <div style={{ marginTop: 8 }}>
                <button onClick={() => {
                  import('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js')
                    .catch(() => {})
                  const el = ref.current?.querySelector('.markdown-body')
                  if (!el || !window.html2pdf) return
                  const clone = el.cloneNode(true)
                  clone.style.cssText = 'background:#fff;color:#000;padding:40px;font-size:12px;'
                  window.html2pdf().set({
                    margin: 10, filename: 'hisob_ai.pdf',
                    html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4' }
                  }).from(clone).save()
                }} className="btn-icon" style={{ fontSize: 11, padding: '3px 8px', gap: 4 }}>
                  <Download size={12} /> PDF
                </button>
              </div>
            )}
          </div>
        )}

        {parsed.actions?.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 2 }}>
            {parsed.actions.map((action, i) => (
              <button key={i} onClick={() => onAction(action)} className="btn btn-ghost btn-sm"
                style={{ borderRadius: 20, padding: '6px 14px' }}>
                {action}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function ChatPage({ initMsg, clearInitMsg }) {
  const toast = useToast()
  const [msgs, setMsgs] = useState([DEFAULT_MSG])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [attachedFiles, setAttachedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [chats, setChats] = useState([])
  const [activeChatId, setActiveChatId] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const endRef = useRef(null)
  const fileRef = useRef(null)
  const inputRef = useRef(null)

  useEffect(() => { fetchChats() }, [])

  const fetchChats = async () => {
    const { data } = await supabase.from('chats').select('id, title').order('updated_at', { ascending: false })
    if (data) setChats(data)
  }

  const loadChat = async (id) => {
    const { data } = await supabase.from('chats').select('messages').eq('id', id).single()
    if (data) { setMsgs(data.messages); setActiveChatId(id) }
  }

  const newChat = () => { setMsgs([DEFAULT_MSG]); setActiveChatId(null); setAttachedFiles([]) }

  const deleteChat = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Удалить этот чат?')) return
    await supabase.from('chats').delete().eq('id', id)
    if (activeChatId === id) newChat()
    fetchChats()
  }

  useEffect(() => {
    if (initMsg) { setInput(initMsg); clearInitMsg?.() }
  }, [initMsg])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs, loading])

  const validateAndAddFiles = useCallback((newFiles) => {
    const fileArr = Array.from(newFiles)
    const errors = []
    const valid = []
    for (const f of fileArr) {
      if (f.size > MAX_FILE_SIZE) { errors.push(`"${f.name}" слишком большой. Максимум 10MB`); continue }
      if (!ALLOWED_MIME.includes(f.type)) { errors.push(`"${f.name}" — неподдерживаемый формат`); continue }
      valid.push(f)
    }
    errors.forEach(e => toast(e, 'error'))
    setAttachedFiles(prev => {
      const merged = [...prev, ...valid]
      if (merged.length > 3) { toast('Максимум 3 файла за раз', 'error'); return merged.slice(0, 3) }
      return merged
    })
  }, [toast])

  const removeFile = (i) => setAttachedFiles(prev => prev.filter((_, idx) => idx !== i))

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)
  const onDrop = (e) => { e.preventDefault(); setIsDragging(false); validateAndAddFiles(e.dataTransfer.files) }

  const send = async (text) => {
    const t = (text || input).trim()
    if (!t && attachedFiles.length === 0) return

    let filesPayload = []
    let filesForMsg = [...attachedFiles]
    if (attachedFiles.length > 0) {
      try {
        filesPayload = await Promise.all(
          attachedFiles.map(async f => ({ base64: await fileToBase64(f), mime_type: f.type }))
        )
      } catch { toast('Ошибка чтения файла', 'error'); return }
    }

    const userText = t || '(файл)'
    const newMsgs = [...msgs, { role: 'user', text: userText, files: filesForMsg }]
    setMsgs(newMsgs)
    setInput('')
    setAttachedFiles([])
    setLoading(true)

    const msgsForDb = newMsgs.map(m => ({ role: m.role, text: m.text }))

    let chatId = activeChatId
    if (!chatId) {
      const title = (userText).slice(0, 30) + (userText.length > 30 ? '...' : '')
      const { data } = await supabase.from('chats').insert({ title, messages: msgsForDb }).select('id').single()
      if (data) { chatId = data.id; setActiveChatId(chatId); fetchChats() }
    } else {
      await supabase.from('chats').update({ messages: msgsForDb, updated_at: new Date() }).eq('id', chatId)
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMsgs.map(m => ({ role: m.role, text: m.text })),
          files: filesPayload,
        }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      const finalMsgs = [...newMsgs, { role: 'ai', text: data.text }]
      setMsgs(finalMsgs)
      const finalForDb = finalMsgs.map(m => ({ role: m.role, text: m.text }))
      if (chatId) await supabase.from('chats').update({ messages: finalForDb }).eq('id', chatId)
    } catch (e) {
      toast('Ошибка соединения', 'error')
      setMsgs(m => [...m, {
        role: 'ai',
        text: `Ошибка: ${e.message}\n\nПроверьте что переменная NVIDIA_API_KEY указана в настройках Vercel.`,
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleAction = (action) => {
    setInput(action)
    inputRef.current?.focus()
    setTimeout(() => send(action), 100)
  }

  const canSend = !loading && (input.trim().length > 0 || attachedFiles.length > 0)

  return (
    <div style={{ display: 'flex', height: '100%', position: 'relative' }}>
      {sidebarOpen && (
        <div style={{
          width: 256, background: 'var(--bg-dark)', borderRight: '1px solid var(--border)',
          display: 'flex', flexDirection: 'column', flexShrink: 0,
        }}>
          <div style={{ padding: 14 }}>
            <button className="btn btn-primary" onClick={newChat} style={{ width: '100%' }}>
              <Plus size={16} /> Новый диалог
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '0 10px 16px' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--muted-dark)', textTransform: 'uppercase', marginBottom: 10, paddingLeft: 4, letterSpacing: 0.5 }}>
              История
            </div>
            {chats.map(c => (
              <div key={c.id} onClick={() => loadChat(c.id)} style={{
                padding: '9px 10px', borderRadius: 'var(--radius-sm)', marginBottom: 4,
                cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                background: c.id === activeChatId ? 'var(--accent-glow)' : 'transparent',
                color: c.id === activeChatId ? 'var(--text-bright)' : 'var(--muted)',
                border: `1px solid ${c.id === activeChatId ? 'rgba(79,142,247,0.2)' : 'transparent'}`,
                transition: 'all .15s',
              }}>
                <div style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={13} /> {c.title}
                </div>
                <button onClick={e => deleteChat(c.id, e)}
                  style={{ background: 'none', border: 'none', color: 'var(--red)', cursor: 'pointer', opacity: c.id === activeChatId ? 1 : 0.4, padding: '0 2px', display: 'flex' }}>
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1, display: 'flex', flexDirection: 'column', height: '100%',
          background: isDragging ? 'rgba(79,142,247,0.03)' : 'var(--bg)',
          border: isDragging ? '2px dashed var(--accent)' : '2px dashed transparent',
          transition: 'all .2s', position: 'relative',
        }}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        {isDragging && (
          <div style={{
            position: 'absolute', inset: 0, zIndex: 50,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(79,142,247,0.06)', backdropFilter: 'blur(2px)',
            pointerEvents: 'none',
          }}>
            <div style={{ textAlign: 'center' }}>
              <Paperclip size={48} style={{ color: 'var(--accent)', marginBottom: 12 }} />
              <div style={{ fontSize: 16, color: 'var(--accent)', fontWeight: 700 }}>Перетащите файл сюда</div>
              <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>JPG, PNG, PDF, TXT — до 10MB</div>
            </div>
          </div>
        )}

        <div style={{ padding: '16px 22px 0', display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          <button className="btn-icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bot size={20} style={{ color: 'var(--accent)' }} /> ИИ-Бухгалтер
            </h1>
            <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
              NVIDIA AI · Анализирует документы и изображения
            </div>
          </div>
        </div>

        <div style={{
          flex: 1, overflowY: 'auto', padding: '16px 22px',
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          {msgs.map((m, i) => <Message key={i} msg={m} onAction={handleAction} />)}

          {loading && (
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{
                width: 34, height: 34, borderRadius: 'var(--radius-md)',
                background: 'var(--gradient-primary)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><Bot size={18} color="#fff" /></div>
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--border)',
                borderRadius: '4px 16px 16px 16px', padding: '14px 18px',
              }} className="typing">
                <span /><span /><span />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div style={{ padding: '12px 22px 20px', borderTop: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            {HINTS.map(h => (
              <button key={h.text} className="btn btn-ghost btn-sm" style={{ borderRadius: 20, fontSize: 12 }}
                onClick={() => send(h.text)}>
                <h.icon size={13} /> {h.text}
              </button>
            ))}
          </div>

          {attachedFiles.length > 0 && (
            <div style={{ display: 'flex', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
              {attachedFiles.map((f, i) => <FileChip key={i} file={f} onRemove={() => removeFile(i)} />)}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <button
              title="Прикрепить файл"
              onClick={() => fileRef.current?.click()}
              className="btn-icon"
              style={{
                width: 42, height: 42, flexShrink: 0,
                background: attachedFiles.length > 0 ? 'var(--accent-glow)' : 'transparent',
                borderColor: attachedFiles.length > 0 ? 'var(--accent)' : 'var(--border)',
                color: attachedFiles.length > 0 ? 'var(--accent)' : 'var(--muted)',
                position: 'relative',
              }}
            >
              <Paperclip size={18} />
              {attachedFiles.length > 0 && (
                <span style={{
                  position: 'absolute', top: -6, right: -6,
                  width: 18, height: 18, borderRadius: '50%',
                  background: 'var(--accent)', color: '#fff',
                  fontSize: 10, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {attachedFiles.length}
                </span>
              )}
            </button>
            <input
              ref={fileRef} type="file" multiple
              accept="image/*,.pdf,.txt,.jpg,.jpeg,.png,.gif,.webp"
              style={{ display: 'none' }}
              onChange={e => { validateAndAddFiles(e.target.files); e.target.value = '' }}
            />

            <input
              ref={inputRef}
              className="input"
              placeholder="Напишите вопрос или прикрепите файл... (Enter — отправить)"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send()}
              style={{ flex: 1 }}
            />

            <button
              className="btn btn-primary"
              onClick={() => send()}
              disabled={!canSend}
              style={{ minWidth: 110, height: 42, flexShrink: 0 }}
            >
              {loading ? '...' : <><Send size={16} /> Отправить</>}
            </button>
          </div>

          <div style={{ fontSize: 11, color: 'var(--muted-dark)', marginTop: 7, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Paperclip size={10} /> Drag & Drop файла в область чата · JPG, PNG, PDF, TXT · до 10MB · до 3 файлов
          </div>
        </div>
      </div>
    </div>
  )
}
