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
  ChevronLeft,
  ChevronRight,
  Check,
  Trash2,
  Edit2,
  AlertCircle,
  Calendar as CalIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface Deadline {
  id: string
  title: string
  date: string
  category: string
  description: string
  done: boolean
}

const CATEGORIES: Record<string, { label: string; color: string; dot: string }> = {
  tax: { label: "Налог", color: "text-red-400", dot: "bg-red-400" },
  report: { label: "Отчёт", color: "text-amber-400", dot: "bg-amber-400" },
  salary: { label: "Зарплата", color: "text-emerald-400", dot: "bg-emerald-400" },
  custom: { label: "Своё", color: "text-blue-400", dot: "bg-blue-400" },
}

const PRESET_DEADLINES = [
  { title: "НДС — уплата", date: "20", category: "tax" },
  { title: "Налог на прибыль — аванс", date: "25", category: "tax" },
  { title: "НДФЛ — перечисление", date: "15", category: "tax" },
  { title: "Отчёт НДС", date: "25", category: "report" },
  { title: "Зарплата — первая часть", date: "15", category: "salary" },
  { title: "Зарплата — вторая часть", date: "30", category: "salary" },
]

const DAYS_RU = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
const MONTHS_RU = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
]

export default function CalendarPage() {
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(new Date().getMonth())
  const [year, setYear] = useState(new Date().getFullYear())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingDeadline, setEditingDeadline] = useState<Deadline | null>(null)
  const [form, setForm] = useState({ title: "", date: "", category: "custom", description: "" })

  useEffect(() => {
    fetchDeadlines()
  }, [])

  const fetchDeadlines = async () => {
    setLoading(false)
    const res = await fetch("/api/deadlines")
    const data = await res.json()
    setDeadlines(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  const openCreate = (date?: string) => {
    setEditingDeadline(null)
    setForm({ title: "", date: date || "", category: "custom", description: "" })
    setDialogOpen(true)
  }

  const openEdit = (dl: Deadline) => {
    setEditingDeadline(dl)
    setForm({ title: dl.title, date: dl.date, category: dl.category, description: dl.description })
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.title || !form.date) return

    if (editingDeadline) {
      await fetch("/api/deadlines", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editingDeadline.id, ...form }),
      })
    } else {
      await fetch("/api/deadlines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
    }
    await fetchDeadlines()
    setDialogOpen(false)
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/deadlines?id=${id}`, { method: "DELETE" })
    setDeadlines((prev) => prev.filter((d) => d.id !== id))
  }

  const toggleDone = async (dl: Deadline) => {
    await fetch("/api/deadlines", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: dl.id, done: !dl.done }),
    })
    setDeadlines((prev) => prev.map((d) => d.id === dl.id ? { ...d, done: !d.done } : d))
  }

  // Calendar grid
  const firstDay = new Date(year, month, 1)
  let startDow = firstDay.getDay() - 1
  if (startDow < 0) startDow = 6
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()

  const getDeadlinesForDate = (dateStr: string) =>
    deadlines.filter((d) => d.date === dateStr)

  const cells: (number | null)[] = []
  for (let i = 0; i < startDow; i++) cells.push(null)
  for (let i = 1; i <= daysInMonth; i++) cells.push(i)

  const pad = (n: number) => String(n).padStart(2, "0")

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(year - 1) }
    else setMonth(month - 1)
  }
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(year + 1) }
    else setMonth(month + 1)
  }

  const upcoming = [...deadlines]
    .filter((d) => !d.done)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8)

  return (
    <>
      <Header title="Календарь" subtitle="Дедлайны и напоминания" onMenuClick={() => {}} />

      <div className="p-6">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Calendar grid */}
          <div className="xl:col-span-3">
            <Card className="border-white/10 bg-white/5">
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <div className="flex items-center gap-3">
                  <Button variant="ghost" size="icon" onClick={prevMonth} className="text-white/50 hover:text-white">
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <CardTitle className="text-white text-lg">
                    {MONTHS_RU[month]} {year}
                  </CardTitle>
                  <Button variant="ghost" size="icon" onClick={nextMonth} className="text-white/50 hover:text-white">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <Button
                  onClick={() => openCreate()}
                  className="bg-gradient-to-r from-blue-600 to-violet-600"
                  size="sm"
                >
                  <Plus className="h-4 w-4 mr-1" /> Дедлайн
                </Button>
              </CardHeader>
              <CardContent>
                {/* Header */}
                <div className="grid grid-cols-7 gap-1 mb-2">
                  {DAYS_RU.map((d) => (
                    <div key={d} className="text-center text-xs text-white/40 py-1">{d}</div>
                  ))}
                </div>

                {/* Days */}
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((day, i) => {
                    if (day === null) return <div key={i} />
                    const dateStr = `${pad(day)}.${pad(month + 1)}.${year}`
                    const dayDeadlines = getDeadlinesForDate(dateStr)
                    const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear()
                    const isSelected = selectedDate === dateStr
                    const hasUrgent = dayDeadlines.some((d) => !d.done)

                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedDate(isSelected ? null : dateStr)}
                        className={cn(
                          "relative aspect-square rounded-lg flex flex-col items-center justify-center p-1 transition",
                          isToday && "ring-1 ring-blue-500",
                          isSelected && "bg-blue-500/20",
                          !isSelected && "hover:bg-white/5",
                          hasUrgent && !isSelected && "bg-red-500/5"
                        )}
                      >
                        <span className={cn(
                          "text-sm",
                          isToday ? "text-blue-400 font-bold" : "text-white/70"
                        )}>
                          {day}
                        </span>
                        {dayDeadlines.length > 0 && (
                          <div className="flex gap-0.5 mt-0.5">
                            {dayDeadlines.slice(0, 3).map((d, di) => (
                              <span
                                key={di}
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  d.done ? "bg-white/20" : CATEGORIES[d.category]?.dot || "bg-blue-400"
                                )}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    )
                  })}
                </div>

                {/* Selected date details */}
                {selectedDate && (
                  <div className="mt-4 p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-white">{selectedDate}</p>
                      <Button size="sm" variant="ghost" onClick={() => openCreate(selectedDate)} className="text-blue-400 text-xs">
                        <Plus className="h-3 w-3 mr-1" /> Добавить
                      </Button>
                    </div>
                    {getDeadlinesForDate(selectedDate).length === 0 ? (
                      <p className="text-xs text-white/40">Нет дедлайнов на эту дату</p>
                    ) : (
                      getDeadlinesForDate(selectedDate).map((dl) => (
                        <div key={dl.id} className="flex items-center gap-2 py-1">
                          <button onClick={() => toggleDone(dl)}>
                            <div className={cn(
                              "h-5 w-5 rounded border flex items-center justify-center",
                              dl.done ? "bg-emerald-500/20 border-emerald-500" : "border-white/20"
                            )}>
                              {dl.done && <Check className="h-3 w-3 text-emerald-400" />}
                            </div>
                          </button>
                          <span className={cn("flex-1 text-sm", dl.done ? "text-white/30 line-through" : "text-white")}>
                            {dl.title}
                          </span>
                          <Badge className={`text-xs ${CATEGORIES[dl.category]?.color || "text-blue-400"}`}>
                            {CATEGORIES[dl.category]?.label || dl.category}
                          </Badge>
                          <button onClick={() => openEdit(dl)} className="text-white/30 hover:text-white">
                            <Edit2 className="h-3 w-3" />
                          </button>
                          <button onClick={() => handleDelete(dl.id)} className="text-white/30 hover:text-red-400">
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <Card className="border-white/10 bg-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-400" />
                  Ближайшие дедлайны
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {upcoming.length === 0 ? (
                  <p className="text-xs text-white/40">Нет активных дедлайнов</p>
                ) : (
                  upcoming.map((dl) => (
                    <div key={dl.id} className="flex items-center gap-2 py-1">
                      <span className={cn("h-2 w-2 rounded-full shrink-0", CATEGORIES[dl.category]?.dot || "bg-blue-400")} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-white truncate">{dl.title}</p>
                        <p className="text-[10px] text-white/40">{dl.date}</p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-white/5">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <CalIcon className="h-4 w-4 text-blue-400" />
                  Типовые дедлайны
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {PRESET_DEADLINES.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      const dateStr = `${pad(parseInt(p.date))}.${pad(month + 1)}.${year}`
                      setForm({ title: p.title, date: dateStr, category: p.category, description: "" })
                      setEditingDeadline(null)
                      setDialogOpen(true)
                    }}
                    className="flex items-center gap-2 w-full px-2 py-1.5 rounded hover:bg-white/5 text-left"
                  >
                    <span className={cn("h-2 w-2 rounded-full shrink-0", CATEGORIES[p.category]?.dot)} />
                    <span className="text-xs text-white/60">{p.title}</span>
                    <span className="text-[10px] text-white/30 ml-auto">{p.date} числа</span>
                  </button>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-[#1a1a24] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>{editingDeadline ? "Редактировать дедлайн" : "Новый дедлайн"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-white/60 text-sm">Название</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Название дедлайна"
                className="bg-white/5 border-white/10 text-white mt-1"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/60 text-sm">Дата</Label>
                <Input
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  placeholder="ДД.ММ.ГГГГ"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">Категория</Label>
                <Select value={form.category} onValueChange={(v) => { if (v) setForm({ ...form, category: v }) }}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORIES).map(([key, val]) => (
                      <SelectItem key={key} value={key}>{val.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label className="text-white/60 text-sm">Описание</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Дополнительная информация"
                className="bg-white/5 border-white/10 text-white mt-1"
                rows={2}
              />
            </div>
            <Button
              onClick={handleSave}
              className="w-full bg-gradient-to-r from-blue-600 to-violet-600"
            >
              {editingDeadline ? "Сохранить" : "Добавить"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
