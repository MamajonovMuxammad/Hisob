"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  Plus,
  FileText,
  Trash2,
  Download,
  ArrowLeft,
  Loader2,
  Search,
} from "lucide-react"

interface DocumentRecord {
  id: string
  type: string
  name: string
  number: string
  date: string
  amount: number
  content: Record<string, unknown>
  createdAt: string
}

const DOC_TYPES: Record<string, { label: string; color: string }> = {
  invoice: { label: "Счёт-фактура", color: "bg-blue-500/20 text-blue-300" },
  act: { label: "Акт", color: "bg-emerald-500/20 text-emerald-300" },
  waybill: { label: "Накладная", color: "bg-amber-500/20 text-amber-300" },
  contract: { label: "Договор", color: "bg-violet-500/20 text-violet-300" },
  payslip: { label: "Расчётный лист", color: "bg-pink-500/20 text-pink-300" },
  payroll: { label: "Ведомость", color: "bg-orange-500/20 text-orange-300" },
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [filter, setFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("all")
  const [createType, setCreateType] = useState("")
  const [generating, setGenerating] = useState(false)

  // Form state
  const [form, setForm] = useState({
    description: "",
    clientName: "",
    clientInn: "",
    amount: "",
    date: new Date().toLocaleDateString("ru-RU"),
  })

  useEffect(() => {
    fetchDocuments()
  }, [])

  const fetchDocuments = async () => {
    setLoading(true)
    const res = await fetch("/api/documents")
    const data = await res.json()
    setDocuments(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  const handleGenerate = async () => {
    if (!createType) return
    setGenerating(true)

    try {
      const prompt = buildPrompt()
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ role: "user", text: prompt }],
        }),
      })
      const data = await res.json()
      const text = data.text || ""

      const docMatch = text.match(/\[DOCUMENT\]([\s\S]*?)\[\/DOCUMENT\]/)
      if (docMatch) {
        const docJson = JSON.parse(docMatch[1].trim())
        await fetch("/api/documents", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: docJson.type || createType,
            name: docJson.title || `${DOC_TYPES[createType]?.label || "Документ"}`,
            date: docJson.date || form.date,
            amount: parseFloat(docJson.total) || parseFloat(form.amount) || 0,
            content: docJson,
          }),
        })
        await fetchDocuments()
        setCreating(false)
        setCreateType("")
        resetForm()
      }
    } catch (err) {
      console.error("Generation error:", err)
    } finally {
      setGenerating(false)
    }
  }

  const buildPrompt = () => {
    const typeLabel = DOC_TYPES[createType]?.label || createType
    let prompt = `Составь ${typeLabel}`
    if (form.clientName) prompt += `, контрагент: ${form.clientName}`
    if (form.clientInn) prompt += `, ИНН: ${form.clientInn}`
    if (form.amount) prompt += `, сумма: ${form.amount} сум`
    if (form.date) prompt += `, дата: ${form.date}`
    if (form.description) prompt += `. Описание: ${form.description}`
    return prompt
  }

  const resetForm = () => {
    setForm({
      description: "",
      clientName: "",
      clientInn: "",
      amount: "",
      date: new Date().toLocaleDateString("ru-RU"),
    })
  }

  const deleteDocument = async (id: string) => {
    await fetch(`/api/documents?id=${id}`, { method: "DELETE" })
    setDocuments((prev) => prev.filter((d) => d.id !== id))
  }

  const filtered = documents.filter((d) => {
    const matchType = typeFilter === "all" || d.type === typeFilter
    const matchSearch = !filter || d.name.toLowerCase().includes(filter.toLowerCase())
    return matchType && matchSearch
  })

  return (
    <>
      <Header title="Документы" subtitle="Создание и управление документами" onMenuClick={() => {}} />

      <div className="p-6 space-y-6">
        {!creating ? (
          <>
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/30" />
                <Input
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Поиск документов..."
                  className="pl-10 bg-white/5 border-white/10 text-white"
                />
              </div>
              <Select value={typeFilter} onValueChange={(v) => { if (v) setTypeFilter(v) }}>
                <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white">
                  <SelectValue placeholder="Тип" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все типы</SelectItem>
                  {Object.entries(DOC_TYPES).map(([key, val]) => (
                    <SelectItem key={key} value={key}>{val.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={() => setCreating(true)}
                className="bg-gradient-to-r from-blue-600 to-violet-600"
              >
                <Plus className="h-4 w-4 mr-2" /> Создать документ
              </Button>
            </div>

            {/* Document list */}
            {loading ? (
              <div className="flex items-center justify-center py-20 text-white/40">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <Card className="border-white/10 bg-white/5">
                <CardContent className="flex flex-col items-center justify-center py-20">
                  <FileText className="h-12 w-12 text-white/20 mb-4" />
                  <p className="text-white/40">Документов пока нет</p>
                  <Button onClick={() => setCreating(true)} variant="ghost" className="mt-4 text-blue-400">
                    Создать первый документ
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filtered.map((doc) => (
                  <Card key={doc.id} className="border-white/10 bg-white/5 hover:bg-white/[0.07] transition">
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge className={DOC_TYPES[doc.type]?.color || "bg-white/10 text-white/60"}>
                            {DOC_TYPES[doc.type]?.label || doc.type}
                          </Badge>
                          <h3 className="text-sm font-medium text-white mt-2">{doc.name}</h3>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-white/30 hover:text-red-400"
                            onClick={() => deleteDocument(doc.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-white/40">
                        <span>{doc.date}</span>
                        {doc.amount > 0 && (
                          <span className="text-white/60">
                            {doc.amount.toLocaleString("ru-RU")} сум
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          /* Create document view */
          <div className="max-w-2xl mx-auto space-y-6">
            <Button
              variant="ghost"
              onClick={() => { setCreating(false); setCreateType("") }}
              className="text-white/50 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4 mr-2" /> Назад
            </Button>

            {!createType ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(DOC_TYPES).map(([key, val]) => (
                  <Card
                    key={key}
                    className="border-white/10 bg-white/5 hover:bg-white/[0.07] cursor-pointer transition"
                    onClick={() => setCreateType(key)}
                  >
                    <CardContent className="p-5 text-center">
                      <FileText className="h-8 w-8 mx-auto text-blue-400 mb-2" />
                      <p className="text-sm font-medium text-white">{val.label}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border-white/10 bg-white/5">
                <CardHeader>
                  <CardTitle className="text-white">
                    {DOC_TYPES[createType]?.label || "Документ"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-white/60 text-sm">Контрагент</Label>
                      <Input
                        value={form.clientName}
                        onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                        placeholder="Название компании"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-white/60 text-sm">ИНН</Label>
                      <Input
                        value={form.clientInn}
                        onChange={(e) => setForm({ ...form, clientInn: e.target.value })}
                        placeholder="ИНН контрагента"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-white/60 text-sm">Сумма (сум)</Label>
                      <Input
                        value={form.amount}
                        onChange={(e) => setForm({ ...form, amount: e.target.value })}
                        placeholder="0"
                        type="number"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-white/60 text-sm">Дата</Label>
                      <Input
                        value={form.date}
                        onChange={(e) => setForm({ ...form, date: e.target.value })}
                        placeholder="ДД.ММ.ГГГГ"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Описание / что включить</Label>
                    <Textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Описание услуг, товаров, условий..."
                      className="bg-white/5 border-white/10 text-white mt-1"
                      rows={4}
                    />
                  </div>
                  <Button
                    onClick={handleGenerate}
                    disabled={generating}
                    className="w-full bg-gradient-to-r from-blue-600 to-violet-600"
                  >
                    {generating ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Генерация...</>
                    ) : (
                      <><FileText className="h-4 w-4 mr-2" /> Сгенерировать с ИИ</>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </>
  )
}
