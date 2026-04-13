"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent } from "@/components/ui/card"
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
  Users,
  Trash2,
  Loader2,
  Briefcase,
  Receipt,
} from "lucide-react"

interface Employee {
  id: string
  name: string
  pinfl: string
  position: string
  salary: number
  hireDate: string
  type: string
}

const fmt = (n: number) => Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ")

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [payslipEmp, setPayslipEmp] = useState<Employee | null>(null)
  const [form, setForm] = useState({
    name: "",
    pinfl: "",
    position: "",
    salary: "",
    hireDate: new Date().toLocaleDateString("ru-RU"),
    type: "staff",
  })

  useEffect(() => {
    fetchEmployees()
  }, [])

  const fetchEmployees = async () => {
    setLoading(true)
    const res = await fetch("/api/employees")
    const data = await res.json()
    setEmployees(Array.isArray(data) ? data : [])
    setLoading(false)
  }

  const handleAdd = async () => {
    if (!form.name || !form.position || !form.salary) return

    await fetch("/api/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        pinfl: form.pinfl,
        position: form.position,
        salary: parseFloat(form.salary),
        hireDate: form.hireDate,
        type: form.type,
      }),
    })
    await fetchEmployees()
    setDialogOpen(false)
    setForm({ name: "", pinfl: "", position: "", salary: "", hireDate: new Date().toLocaleDateString("ru-RU"), type: "staff" })
  }

  const handleDelete = async (id: string) => {
    await fetch(`/api/employees?id=${id}`, { method: "DELETE" })
    setEmployees((prev) => prev.filter((e) => e.id !== id))
  }

  const totalSalary = employees.reduce((s, e) => s + e.salary, 0)

  return (
    <>
      <Header title="Сотрудники" subtitle={`${employees.length} сотрудников`} onMenuClick={() => {}} />

      <div className="p-6 space-y-6">
        {/* Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <Users className="h-6 w-6 text-blue-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">Всего</p>
                <p className="text-xl font-bold text-white">{employees.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-violet-500/20 flex items-center justify-center">
                <Briefcase className="h-6 w-6 text-violet-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">ФОТ</p>
                <p className="text-xl font-bold text-white">{fmt(totalSalary)} сум</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-white/10 bg-white/5">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
                <Receipt className="h-6 w-6 text-amber-400" />
              </div>
              <div>
                <p className="text-sm text-white/50">Соцналог (12%)</p>
                <p className="text-xl font-bold text-amber-400">{fmt(totalSalary * 0.12)} сум</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Button
          onClick={() => setDialogOpen(true)}
          className="bg-gradient-to-r from-blue-600 to-violet-600"
        >
          <Plus className="h-4 w-4 mr-2" /> Добавить сотрудника
        </Button>

        {/* Employee cards */}
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-white/40" />
          </div>
        ) : employees.length === 0 ? (
          <Card className="border-white/10 bg-white/5">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <Users className="h-12 w-12 text-white/20 mb-4" />
              <p className="text-white/40">Сотрудников пока нет</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {employees.map((emp) => (
              <Card key={emp.id} className="border-white/10 bg-white/5">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-medium text-white">{emp.name}</h3>
                      <p className="text-xs text-white/40">{emp.position}</p>
                    </div>
                    <Badge className={emp.type === "staff" ? "bg-blue-500/20 text-blue-300" : "bg-amber-500/20 text-amber-300"}>
                      {emp.type === "staff" ? "Штат" : "ГПХ"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-white/40">Оклад:</span>
                      <p className="text-white font-medium">{fmt(emp.salary)} сум</p>
                    </div>
                    <div>
                      <span className="text-white/40">К выплате:</span>
                      <p className="text-emerald-400 font-medium">{fmt(emp.salary * 0.84)} сум</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-blue-400 hover:text-blue-300 text-xs"
                      onClick={() => setPayslipEmp(emp)}
                    >
                      <Receipt className="h-3 w-3 mr-1" /> Расчётный лист
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-white/30 hover:text-red-400 ml-auto"
                      onClick={() => handleDelete(emp.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Add Employee Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-[#1a1a24] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle>Добавить сотрудника</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white/60 text-sm">ФИО</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Иванов Иван Иванович"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">ПИНФЛ</Label>
                <Input
                  value={form.pinfl}
                  onChange={(e) => setForm({ ...form, pinfl: e.target.value })}
                  placeholder="12345678901234"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">Должность</Label>
                <Input
                  value={form.position}
                  onChange={(e) => setForm({ ...form, position: e.target.value })}
                  placeholder="Менеджер"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">Оклад (сум)</Label>
                <Input
                  type="number"
                  value={form.salary}
                  onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  placeholder="0"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">Дата приёма</Label>
                <Input
                  value={form.hireDate}
                  onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
                  placeholder="ДД.ММ.ГГГГ"
                  className="bg-white/5 border-white/10 text-white mt-1"
                />
              </div>
              <div>
                <Label className="text-white/60 text-sm">Тип</Label>
                <Select value={form.type} onValueChange={(v) => { if (v) setForm({ ...form, type: v }) }}>
                  <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="staff">Штат</SelectItem>
                    <SelectItem value="gph">ГПХ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button onClick={handleAdd} className="w-full bg-gradient-to-r from-blue-600 to-violet-600">
              Добавить
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Payslip Dialog */}
      <Dialog open={!!payslipEmp} onOpenChange={() => setPayslipEmp(null)}>
        <DialogContent className="bg-[#1a1a24] border-white/10 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Расчётный лист</DialogTitle>
          </DialogHeader>
          {payslipEmp && (
            <div className="space-y-4 pt-2">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-white/50">Сотрудник:</span><span className="text-white">{payslipEmp.name}</span></div>
                <div className="flex justify-between"><span className="text-white/50">Должность:</span><span className="text-white">{payslipEmp.position}</span></div>
                <div className="border-t border-white/10 pt-2" />
                <div className="flex justify-between"><span className="text-white/50">Оклад (gross):</span><span className="text-white">{fmt(payslipEmp.salary)} сум</span></div>
                <div className="flex justify-between"><span className="text-white/50">НДФЛ (12%):</span><span className="text-red-400">−{fmt(payslipEmp.salary * 0.12)} сум</span></div>
                <div className="flex justify-between"><span className="text-white/50">ИНПС (4%):</span><span className="text-red-400">−{fmt(payslipEmp.salary * 0.04)} сум</span></div>
                <div className="border-t border-white/10 pt-2" />
                <div className="flex justify-between font-medium">
                  <span className="text-white">К выплате (net):</span>
                  <span className="text-emerald-400 text-lg font-bold">{fmt(payslipEmp.salary * 0.84)} сум</span>
                </div>
                <div className="border-t border-white/10 pt-2" />
                <div className="flex justify-between text-xs"><span className="text-white/40">Соцналог (12%, работодатель):</span><span className="text-amber-400">{fmt(payslipEmp.salary * 0.12)} сум</span></div>
                <div className="flex justify-between text-xs"><span className="text-white/40">Итого расход компании:</span><span className="text-white">{fmt(payslipEmp.salary * 1.12)} сум</span></div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
