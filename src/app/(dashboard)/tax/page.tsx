"use client"

import { useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calculator, MessageSquare, ArrowRight } from "lucide-react"
import Link from "next/link"

const fmt = (n: number) =>
  Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ")

export default function TaxPage() {
  return (
    <>
      <Header title="Налоговый калькулятор" subtitle="Расчёт налогов для бизнеса в Узбекистане" onMenuClick={() => {}} />

      <div className="p-6 space-y-6 max-w-4xl">
        <Tabs defaultValue="usn" className="space-y-6">
          <TabsList className="bg-white/5 border border-white/10">
            <TabsTrigger value="usn" className="data-[state=active]:bg-white/10 text-white">
              УСН (Упрощёнка)
            </TabsTrigger>
            <TabsTrigger value="osn" className="data-[state=active]:bg-white/10 text-white">
              ООО на ОСН
            </TabsTrigger>
            <TabsTrigger value="salary" className="data-[state=active]:bg-white/10 text-white">
              Зарплата
            </TabsTrigger>
          </TabsList>

          <TabsContent value="usn">
            <USNCalculator />
          </TabsContent>
          <TabsContent value="osn">
            <OSNCalculator />
          </TabsContent>
          <TabsContent value="salary">
            <SalaryCalculator />
          </TabsContent>
        </Tabs>

        <Card className="border-white/10 bg-white/5">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-blue-400" />
              <div>
                <p className="text-sm text-white">Сложный вопрос по налогам?</p>
                <p className="text-xs text-white/40">Спросите у ИИ бухгалтера</p>
              </div>
            </div>
            <Link href="/chat">
              <Button variant="ghost" className="text-blue-400 hover:text-blue-300">
                Перейти в чат <ArrowRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function USNCalculator() {
  const [revenue, setRevenue] = useState("")
  const [rate, setRate] = useState("4")

  const rev = parseFloat(revenue) || 0
  const r = parseFloat(rate) / 100
  const tax = rev * r

  return (
    <Card className="border-white/10 bg-white/5">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Calculator className="h-5 w-5 text-blue-400" />
          УСН — Упрощённая система налогообложения
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label className="text-white/60 text-sm">Выручка (сум)</Label>
            <Input
              type="number"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              placeholder="0"
              className="bg-white/5 border-white/10 text-white mt-1"
            />
          </div>
          <div>
            <Label className="text-white/60 text-sm">Ставка</Label>
            <div className="flex gap-2 mt-1">
              <Button
                variant={rate === "4" ? "default" : "ghost"}
                className={rate === "4" ? "bg-blue-600" : "bg-white/5 text-white/60"}
                onClick={() => setRate("4")}
              >
                4%
              </Button>
              <Button
                variant={rate === "6" ? "default" : "ghost"}
                className={rate === "6" ? "bg-blue-600" : "bg-white/5 text-white/60"}
                onClick={() => setRate("6")}
              >
                6%
              </Button>
            </div>
          </div>
        </div>

        {rev > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Выручка:</span>
              <span className="text-white">{fmt(rev)} сум</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Ставка:</span>
              <span className="text-white">{rate}%</span>
            </div>
            <div className="border-t border-white/10 pt-2 flex justify-between">
              <span className="text-white font-medium">Налог к уплате:</span>
              <span className="text-blue-400 font-bold text-lg">{fmt(tax)} сум</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function OSNCalculator() {
  const [revenue, setRevenue] = useState("")
  const [expenses, setExpenses] = useState("")
  const [inputVat, setInputVat] = useState("")

  const rev = parseFloat(revenue) || 0
  const exp = parseFloat(expenses) || 0
  const inVat = parseFloat(inputVat) || 0

  const outputVat = rev * 0.12
  const vatToPay = Math.max(0, outputVat - inVat)
  const profit = rev - exp
  const profitTax = Math.max(0, profit * 0.15)

  return (
    <Card className="border-white/10 bg-white/5">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Calculator className="h-5 w-5 text-violet-400" />
          ООО на ОСН — Общая система
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label className="text-white/60 text-sm">Выручка (сум)</Label>
            <Input
              type="number"
              value={revenue}
              onChange={(e) => setRevenue(e.target.value)}
              placeholder="0"
              className="bg-white/5 border-white/10 text-white mt-1"
            />
          </div>
          <div>
            <Label className="text-white/60 text-sm">Расходы (сум)</Label>
            <Input
              type="number"
              value={expenses}
              onChange={(e) => setExpenses(e.target.value)}
              placeholder="0"
              className="bg-white/5 border-white/10 text-white mt-1"
            />
          </div>
          <div>
            <Label className="text-white/60 text-sm">Входящий НДС (сум)</Label>
            <Input
              type="number"
              value={inputVat}
              onChange={(e) => setInputVat(e.target.value)}
              placeholder="0"
              className="bg-white/5 border-white/10 text-white mt-1"
            />
          </div>
        </div>

        {rev > 0 && (
          <div className="mt-4 p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-white/60">НДС исходящий (12%):</span>
              <span className="text-white">{fmt(outputVat)} сум</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-white/60">НДС входящий:</span>
              <span className="text-white">−{fmt(inVat)} сум</span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span className="text-white">НДС к уплате:</span>
              <span className="text-violet-400">{fmt(vatToPay)} сум</span>
            </div>
            <div className="border-t border-white/10 pt-2" />
            <div className="flex justify-between text-sm">
              <span className="text-white/60">Прибыль:</span>
              <span className="text-white">{fmt(profit)} сум</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white font-medium">Налог на прибыль (15%):</span>
              <span className="text-violet-400 font-bold text-lg">{fmt(profitTax)} сум</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SalaryCalculator() {
  const [gross, setGross] = useState("")

  const g = parseFloat(gross) || 0
  const ndfl = g * 0.12
  const inps = g * 0.04
  const net = g - ndfl - inps
  const socialTax = g * 0.12
  const totalEmployer = g + socialTax

  return (
    <Card className="border-white/10 bg-white/5">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Calculator className="h-5 w-5 text-emerald-400" />
          Зарплата — расчёт налогов
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label className="text-white/60 text-sm">Оклад (gross, сум)</Label>
          <Input
            type="number"
            value={gross}
            onChange={(e) => setGross(e.target.value)}
            placeholder="0"
            className="bg-white/5 border-white/10 text-white mt-1 max-w-xs"
          />
        </div>

        {g > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
              <p className="text-sm font-medium text-white">Удержания с работника</p>
              <div className="flex justify-between text-sm">
                <span className="text-white/60">НДФЛ (12%):</span>
                <span className="text-white">{fmt(ndfl)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/60">ИНПС (4%):</span>
                <span className="text-white">{fmt(inps)}</span>
              </div>
              <div className="border-t border-white/10 pt-2 flex justify-between">
                <span className="text-white font-medium">К выплате (net):</span>
                <span className="text-emerald-400 font-bold">{fmt(net)} сум</span>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
              <p className="text-sm font-medium text-white">Расходы работодателя</p>
              <div className="flex justify-between text-sm">
                <span className="text-white/60">Оклад (gross):</span>
                <span className="text-white">{fmt(g)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-white/60">Соцналог (12%):</span>
                <span className="text-white">{fmt(socialTax)}</span>
              </div>
              <div className="border-t border-white/10 pt-2 flex justify-between">
                <span className="text-white font-medium">Итого расход:</span>
                <span className="text-amber-400 font-bold">{fmt(totalEmployer)} сум</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
