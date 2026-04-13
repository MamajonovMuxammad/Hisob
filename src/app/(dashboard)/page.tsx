"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  TrendingUp,
  TrendingDown,
  Users,
  FileText,
  ArrowRight,
  DollarSign,
  Receipt,
  BarChart3,
} from "lucide-react"
import Link from "next/link"

interface Transaction {
  id: string
  type: string
  amount: number
  category: string
  date: string
}
interface Document {
  id: string
  type: string
  name: string
  date: string
  amount: number
}

export default function DashboardPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [documents, setDocuments] = useState<Document[]>([])
  const [employeeCount, setEmployeeCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch("/api/transactions").then((r) => r.json()),
      fetch("/api/documents").then((r) => r.json()),
      fetch("/api/employees").then((r) => r.json()),
    ])
      .then(([txs, docs, emps]) => {
        setTransactions(Array.isArray(txs) ? txs : [])
        setDocuments(Array.isArray(docs) ? docs : [])
        setEmployeeCount(Array.isArray(emps) ? emps.length : 0)
      })
      .finally(() => setLoading(false))
  }, [])

  const now = new Date()
  const currentMonth = now.getMonth()
  const currentYear = now.getFullYear()

  const monthTxs = transactions.filter((t) => {
    const parts = t.date?.split(".") || []
    if (parts.length === 3) {
      const m = parseInt(parts[1]) - 1
      const y = parseInt(parts[2])
      return m === currentMonth && y === currentYear
    }
    return false
  })

  const income = monthTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
  const expense = monthTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
  const profit = income - expense

  const fmt = (n: number) =>
    n.toLocaleString("ru-RU", { maximumFractionDigits: 0 }).replace(/,/g, " ")

  const recentDocs = documents.slice(0, 5)

  const weeklyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    const dayStr = d.toLocaleDateString("ru-RU")
    const dayTxs = transactions.filter((t) => t.date === dayStr)
    return {
      day: d.toLocaleDateString("ru-RU", { weekday: "short" }),
      income: dayTxs.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0),
      expense: dayTxs.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0),
    }
  })

  const maxVal = Math.max(...weeklyData.map((d) => Math.max(d.income, d.expense)), 1)

  const STAT_CARDS = [
    { label: "Доходы", value: fmt(income), icon: TrendingUp, color: "text-emerald-400", bg: "from-emerald-500/20 to-emerald-500/5" },
    { label: "Расходы", value: fmt(expense), icon: TrendingDown, color: "text-red-400", bg: "from-red-500/20 to-red-500/5" },
    { label: "Прибыль", value: fmt(profit), icon: DollarSign, color: "text-blue-400", bg: "from-blue-500/20 to-blue-500/5" },
    { label: "Сотрудники", value: String(employeeCount), icon: Users, color: "text-violet-400", bg: "from-violet-500/20 to-violet-500/5" },
  ]

  const QUICK_ACTIONS = [
    { label: "ИИ Бухгалтер", href: "/chat", icon: Receipt },
    { label: "Новый документ", href: "/documents", icon: FileText },
    { label: "Налоги", href: "/tax", icon: BarChart3 },
    { label: "Добавить доход", href: "/income", icon: TrendingUp },
  ]

  return (
    <>
      <Header title="Дашборд" subtitle={`${now.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}`} onMenuClick={() => {}} />

      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {STAT_CARDS.map((s) => (
            <Card key={s.label} className="border-white/10 bg-white/5">
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-white/50">{s.label}</p>
                    <p className="text-2xl font-bold text-white mt-1">
                      {loading ? "..." : s.value}
                    </p>
                  </div>
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${s.bg}`}>
                    <s.icon className={`h-6 w-6 ${s.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Weekly chart */}
          <Card className="xl:col-span-2 border-white/10 bg-white/5">
            <CardHeader>
              <CardTitle className="text-white text-base">Доходы и расходы за неделю</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 h-48">
                {weeklyData.map((d, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="flex gap-1 items-end w-full h-40">
                      <div
                        className="flex-1 bg-emerald-500/60 rounded-t"
                        style={{ height: `${(d.income / maxVal) * 100}%`, minHeight: d.income ? 4 : 0 }}
                      />
                      <div
                        className="flex-1 bg-red-500/60 rounded-t"
                        style={{ height: `${(d.expense / maxVal) * 100}%`, minHeight: d.expense ? 4 : 0 }}
                      />
                    </div>
                    <span className="text-xs text-white/40">{d.day}</span>
                  </div>
                ))}
              </div>
              <div className="flex gap-4 mt-4 text-xs text-white/50">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500/60" /> Доходы</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-500/60" /> Расходы</span>
              </div>
            </CardContent>
          </Card>

          {/* Quick actions */}
          <Card className="border-white/10 bg-white/5">
            <CardHeader>
              <CardTitle className="text-white text-base">Быстрые действия</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {QUICK_ACTIONS.map((a) => (
                <Link key={a.href} href={a.href}>
                  <Button
                    variant="ghost"
                    className="w-full justify-between h-12 text-white/70 hover:text-white hover:bg-white/5"
                  >
                    <span className="flex items-center gap-3">
                      <a.icon className="h-4 w-4" />
                      {a.label}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Recent documents */}
        <Card className="border-white/10 bg-white/5">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white text-base">Последние документы</CardTitle>
            <Link href="/documents">
              <Button variant="ghost" size="sm" className="text-white/50 hover:text-white">
                Все <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-white/40 text-sm">Загрузка...</p>
            ) : recentDocs.length === 0 ? (
              <p className="text-white/40 text-sm">Документов пока нет</p>
            ) : (
              <div className="space-y-2">
                {recentDocs.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-white/5">
                    <div className="flex items-center gap-3">
                      <FileText className="h-4 w-4 text-white/40" />
                      <div>
                        <p className="text-sm text-white">{doc.name}</p>
                        <p className="text-xs text-white/40">{doc.date}</p>
                      </div>
                    </div>
                    <span className="text-sm text-white/60">{fmt(doc.amount)} сум</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
