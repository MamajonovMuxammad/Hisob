"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
  TrendingUp,
  TrendingDown,
  Trash2,
  Loader2,
} from "lucide-react"

interface Transaction {
  id: string
  type: string
  amount: number
  category: string
  description: string
  date: string
}

const INCOME_CATS = ["Продажи", "Услуги", "Аренда", "Инвестиции", "Другое"]
const EXPENSE_CATS = ["Закупки", "Аренда", "Зарплата", "Налоги", "Коммуналка", "Транспорт", "Реклама", "Другое"]

export default function IncomePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [txType, setTxType] = useState<"income" | "expense">("income")
  const [form, setForm] = useState({ amount: "", category: "", description: "", date: new Date().toLocaleDateString("ru-RU") })

  useEffect(() => {
    fetchTransactions()
  }, [])

  const fetchTransactions = async () => {
    setLoading(true)
    const res = await fetch("/api/transactions")
    const data = await res.json()
    setTransactions(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  const handleAdd = async () => {
    if (!form.amount || !form.category) return

    await fetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: txType,
        amount: parseFloat(form.amount),
        category: form.category,
        description: form.description,
        date: form.date,
      }),
    })
    await fetchTransactions()
    setDialogOpen(false)
    setForm({ amount: "", category: "", description: "", date: new Date().toLocaleDateString("ru-RU") })
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/transactions?id=${id}`, { method: "DELETE" })
    setTransactions((prev) => prev.filter((t) => t.id !== id))
  }

  const income = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0)
  const fmt = (n: number) => n.toLocaleString("ru-RU").replace(/,/g, " ")

  return (
    <>
      <Header title="Доходы и Расходы" subtitle="Учёт финансовых операций" onMenuClick={() => {}} />

      <div className="p-6 space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">Доходы</p>
                <p className="text-xl font-bold text-emerald-400">{fmt(income)} сум</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                <TrendingDown className="h-6 w-6 text-red-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">Расходы</p>
                <p className="text-xl font-bold text-red-400">{fmt(expense)} сум</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">Прибыль</p>
                <p className="text-xl font-bold text-blue-400">{fmt(income - expense)} сум</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Add buttons */}
        <div className="flex gap-3">
          <Button
            onClick={() => { setTxType("income"); setDialogOpen(true) }}
            className="bg-emerald-600 hover:bg-emerald-500"
          >
            <Plus className="h-4 w-4 mr-2" /> Доход
          </Button>
          <Button
            onClick={() => { setTxType("expense"); setDialogOpen(true) }}
            className="bg-red-600 hover:bg-red-500"
          >
            <Plus className="h-4 w-4 mr-2" /> Расход
          </Button>
        </div>

        {/* Transaction list */}
        <Card className="border-white/10 bg-white/5">
          <CardHeader>
            <CardTitle className="text-white text-base">Операции</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-white/40" />
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-center text-white/40 py-10">Операций пока нет</p>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3 px-4 rounded-lg hover:bg-white/5 group">
                    <div className="flex items-center gap-3">
                      {tx.type === "income" ? (
                        <TrendingUp className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-400" />
                      )}
                      <div>
                        <p className="text-sm text-white">{tx.description || tx.category}</p>
                        <p className="text-xs text-white/40">{tx.category} • {tx.date}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-medium ${tx.type === "income" ? "text-emerald-400" : "text-red-400"}`}>
                        {tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-400"
                        onClick={() => handleDelete(tx.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-[#1a1a24] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>{txType === "income" ? "Добавить доход" : "Добавить расход"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-white/60 text-sm">Сумма (сум)</Label>
              <Input
                type="number"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                className="bg-white/5 border-white/10 text-white mt-1"
              />
            </div>
            <div>
              <Label className="text-white/60 text-sm">Категория</Label>
              <Select value={form.category} onValueChange={(v) => { if (v) setForm({ ...form, category: v }) }}>
                <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  {(txType === "income" ? INCOME_CATS : EXPENSE_CATS).map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-white/60 text-sm">Описание</Label>
              <Input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Описание операции"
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
            <Button
              onClick={handleAdd}
              className={`w-full ${txType === "income" ? "bg-emerald-600 hover:bg-emerald-500" : "bg-red-600 hover:bg-red-500"}`}
            >
              Добавить
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
