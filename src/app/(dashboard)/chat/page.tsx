"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Send,
  Plus,
  Trash2,
  Paperclip,
  X,
  Loader2,
  MessageSquare,
  Bot,
  User,
  FileText,
} from "lucide-react"
import { cn } from "@/lib/utils"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

interface ChatMessage {
  role: "user" | "ai"
  text: string
  files?: { name: string; mime_type: string; base64: string }[]
}

interface ChatThread {
  id: string
  title: string
  updatedAt?: string
}

interface ParsedAI {
  plainText: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  document?: any
  actions?: string[]
}

function parseAIResponse(text: string): ParsedAI {
  const result: ParsedAI = { plainText: text }

  const docMatch = text.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
  if (docMatch) {
    try {
      result.document = JSON.parse(docMatch[1].trim())
      result.plainText = text.replace(/\[DOCUMENT\][\s\S]*?\[\/DOCUMENT\]/, "").trim()
    } catch { /* skip */ }
  }

  const actMatch = text.match(/\[ACTIONS\]([\s\S]*?)\[\/ACTIONS\]/)
  if (actMatch) {
    try {
      result.actions = JSON.parse(actMatch[1].trim())
      result.plainText = result.plainText.replace(/\[ACTIONS\][\s\S]*?\[\/ACTIONS\]/, "").trim()
    } catch { /* skip */ }
  }

  return result
}

export default function ChatPage() {
  const [threads, setThreads] = useState<ChatThread[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [files, setFiles] = useState<{ name: string; mime_type: string; base64: string }[]>([])
  const [loading, setLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const chatEndRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch("/api/chats")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setThreads(data)
      })
  }, [])

  const scrollToBottom = useCallback(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  const loadChat = async (id: string) => {
    setActiveId(id)
    const res = await fetch(`/api/chats`)
    const allChats = await res.json()
    const found = allChats.find?.((c: { id: string }) => c.id === id)
    if (found) {
      const full = await fetch("/api/chats")
      const all = await full.json()
      const chat = all.find?.((c: { id: string; messages?: ChatMessage[] }) => c.id === id)
      if (chat?.messages) {
        setMessages(Array.isArray(chat.messages) ? chat.messages : [])
      }
    }
  }

  const createChat = async () => {
    const res = await fetch("/api/chats", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Новый чат" }),
    })
    const chat = await res.json()
    setThreads((prev) => [{ id: chat.id, title: chat.title }, ...prev])
    setActiveId(chat.id)
    setMessages([])
  }

  const deleteChat = async (id: string) => {
    await fetch(`/api/chats?id=${id}`, { method: "DELETE" })
    setThreads((prev) => prev.filter((t) => t.id !== id))
    if (activeId === id) {
      setActiveId(null)
      setMessages([])
    }
  }

  const saveMessages = async (chatId: string, msgs: ChatMessage[], title?: string) => {
    await fetch("/api/chats", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: chatId, messages: msgs, title }),
    })
  }

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1]
      setFiles((prev) => [...prev, { name: file.name, mime_type: file.type, base64 }])
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  const sendMessage = async () => {
    if (!input.trim() && files.length === 0) return
    if (!activeId) await createChat()

    const userMsg: ChatMessage = { role: "user", text: input, files: files.length > 0 ? files : undefined }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput("")
    setFiles([])
    setLoading(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({ role: m.role, text: m.text })),
          files: userMsg.files,
        }),
      })

      const data = await res.json()
      const aiMsg: ChatMessage = {
        role: "ai",
        text: data.text || data.error || "Ошибка",
      }
      const allMsgs = [...newMessages, aiMsg]
      setMessages(allMsgs)

      if (activeId) {
        const title = newMessages.length === 1 ? input.slice(0, 50) : undefined
        await saveMessages(activeId, allMsgs, title)
        if (title) {
          setThreads((prev) => prev.map((t) => (t.id === activeId ? { ...t, title } : t)))
        }
      }
    } catch {
      setMessages([...newMessages, { role: "ai", text: "Ошибка подключения к серверу" }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleAction = (action: string) => {
    setInput(action)
  }

  return (
    <>
      <Header title="ИИ Бухгалтер" onMenuClick={() => {}} />
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Thread sidebar */}
        <div className={cn(
          "border-r border-white/10 bg-[#0d0d14] flex flex-col transition-all",
          sidebarOpen ? "w-72" : "w-0 overflow-hidden"
        )}>
          <div className="p-3">
            <Button onClick={createChat} className="w-full bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500">
              <Plus className="h-4 w-4 mr-2" /> Новый чат
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {threads.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer group",
                  activeId === t.id ? "bg-white/10 text-white" : "text-white/50 hover:bg-white/5 hover:text-white"
                )}
                onClick={() => loadChat(t.id)}
              >
                <MessageSquare className="h-4 w-4 shrink-0" />
                <span className="flex-1 truncate text-sm">{t.title}</span>
                <button
                  onClick={(e) => { e.stopPropagation(); deleteChat(t.id) }}
                  className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="absolute top-20 left-1 z-10 p-1 text-white/30 hover:text-white lg:hidden"
          >
            <MessageSquare className="h-4 w-4" />
          </button>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center mb-4">
                  <Bot className="h-8 w-8 text-white" />
                </div>
                <h2 className="text-xl font-semibold text-white">Hisob ИИ Бухгалтер</h2>
                <p className="text-white/50 mt-2 max-w-md">
                  Задайте вопрос по бухгалтерии, загрузите документ для анализа или попросите составить счёт-фактуру, акт, договор
                </p>
              </div>
            )}

            {messages.map((msg, i) => {
              const isAi = msg.role === "ai"
              const parsed = isAi ? parseAIResponse(msg.text) : null

              return (
                <div key={i} className={cn("flex gap-3 max-w-3xl", isAi ? "" : "ml-auto flex-row-reverse")}>
                  <div className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                    isAi ? "bg-gradient-to-br from-blue-500 to-violet-600" : "bg-white/10"
                  )}>
                    {isAi ? <Bot className="h-4 w-4 text-white" /> : <User className="h-4 w-4 text-white" />}
                  </div>

                  <div className={cn(
                    "rounded-2xl px-4 py-3 max-w-[80%]",
                    isAi ? "bg-white/5 text-white" : "bg-blue-600/20 text-white"
                  )}>
                    {msg.files?.map((f, fi) => (
                      <div key={fi} className="flex items-center gap-2 mb-2 text-xs text-white/50">
                        <Paperclip className="h-3 w-3" /> {f.name}
                      </div>
                    ))}

                    {isAi && parsed ? (
                      <>
                        {parsed.plainText && (
                          <div className="prose prose-invert prose-sm max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {parsed.plainText}
                            </ReactMarkdown>
                          </div>
                        )}

                        {parsed.document && (
                          <DocumentPreview doc={parsed.document} />
                        )}

                        {parsed.actions && parsed.actions.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-3">
                            {parsed.actions.map((a, ai) => (
                              <button
                                key={ai}
                                onClick={() => handleAction(a)}
                                className="text-xs px-3 py-1.5 rounded-full bg-blue-500/20 text-blue-300 hover:bg-blue-500/30 transition"
                              >
                                {a}
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              )
            })}

            {loading && (
              <div className="flex gap-3 max-w-3xl">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600">
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className="rounded-2xl px-4 py-3 bg-white/5">
                  <Loader2 className="h-5 w-5 text-white/50 animate-spin" />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="border-t border-white/10 p-4">
            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {files.map((f, i) => (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 text-sm text-white/70">
                    <Paperclip className="h-3 w-3" />
                    {f.name}
                    <button onClick={() => setFiles((prev) => prev.filter((_, fi) => fi !== i))}>
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileAdd}
              />
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-white/40 hover:text-white"
                onClick={() => fileRef.current?.click()}
              >
                <Paperclip className="h-5 w-5" />
              </Button>
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Задайте вопрос или загрузите документ..."
                className="min-h-[44px] max-h-32 resize-none bg-white/5 border-white/10 text-white placeholder:text-white/30"
                rows={1}
              />
              <Button
                onClick={sendMessage}
                disabled={loading || (!input.trim() && files.length === 0)}
                className="shrink-0 bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function DocumentPreview({ doc }: { doc: any }) {
  return (
    <div className="mt-3 p-4 rounded-xl border border-white/10 bg-white/5 space-y-3">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-blue-400" />
        <span className="font-semibold text-white text-sm">{doc.title || "Документ"}</span>
        {doc.date && <span className="text-xs text-white/40 ml-auto">{doc.date}</span>}
      </div>

      {doc.fields && typeof doc.fields === "object" && (
        <div className="grid grid-cols-2 gap-2 text-xs">
          {Object.entries(doc.fields).map(([k, v]) => (
            <div key={k}>
              <span className="text-white/40">{k}:</span>{" "}
              <span className="text-white">{String(v)}</span>
            </div>
          ))}
        </div>
      )}

      {Array.isArray(doc.items) && doc.items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/10 text-white/40">
                <th className="py-1 text-left">№</th>
                <th className="py-1 text-left">Наименование</th>
                <th className="py-1 text-right">Кол-во</th>
                <th className="py-1 text-right">Цена</th>
                <th className="py-1 text-right">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {doc.items.map((item: any, i: number) => (
                <tr key={i} className="border-b border-white/5 text-white">
                  <td className="py-1">{item.num || i + 1}</td>
                  <td className="py-1">{item.name}</td>
                  <td className="py-1 text-right">{item.qty} {item.unit}</td>
                  <td className="py-1 text-right">{item.price}</td>
                  <td className="py-1 text-right">{item.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {doc.total && (
        <div className="text-right font-semibold text-white text-sm">
          Итого: {doc.total} сум
        </div>
      )}
    </div>
  )
}
/* eslint-enable @typescript-eslint/no-explicit-any */
