"use client"

import { useEffect, useState } from "react"
import { Header } from "@/components/layout/Header"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Save, Loader2, Building2 } from "lucide-react"

interface CompanySettings {
  name: string
  inn: string
  oked: string
  taxSystem: string
  address: string
  bank: string
  account: string
  director: string
  accountant: string
}

const EMPTY: CompanySettings = {
  name: "", inn: "", oked: "", taxSystem: "usn",
  address: "", bank: "", account: "", director: "", accountant: "",
}

export default function SettingsPage() {
  const [form, setForm] = useState<CompanySettings>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data && !data.error) {
          setForm({
            name: data.name || "",
            inn: data.inn || "",
            oked: data.oked || "",
            taxSystem: data.taxSystem || "usn",
            address: data.address || "",
            bank: data.bank || "",
            account: data.account || "",
            director: data.director || "",
            accountant: data.accountant || "",
          })
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaving(true)
    await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const set = (key: keyof CompanySettings, val: string) =>
    setForm((prev) => ({ ...prev, [key]: val }))

  return (
    <>
      <Header title="Настройки" subtitle="Реквизиты компании для генерации документов" onMenuClick={() => {}} />

      <div className="p-6 max-w-3xl">
        <Card className="border-white/10 bg-white/5">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-400" />
              Реквизиты компании
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-white/40" />
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-white/60 text-sm">Название организации</Label>
                    <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="ООО «Пример»" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">ИНН</Label>
                    <Input value={form.inn} onChange={(e) => set("inn", e.target.value)} placeholder="123456789" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">ОКЭД</Label>
                    <Input value={form.oked} onChange={(e) => set("oked", e.target.value)} placeholder="62010" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Система налогообложения</Label>
                    <Select value={form.taxSystem} onValueChange={(v) => { if (v) set("taxSystem", v) }}>
                      <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="usn">УСН (упрощёнка)</SelectItem>
                        <SelectItem value="osn">ООО на ОСН</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="text-white/60 text-sm">Адрес</Label>
                    <Input value={form.address} onChange={(e) => set("address", e.target.value)} placeholder="г. Ташкент, ..." className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Банк</Label>
                    <Input value={form.bank} onChange={(e) => set("bank", e.target.value)} placeholder="Kapitalbank" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Расчётный счёт</Label>
                    <Input value={form.account} onChange={(e) => set("account", e.target.value)} placeholder="20208000..." className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Директор</Label>
                    <Input value={form.director} onChange={(e) => set("director", e.target.value)} placeholder="Иванов И.И." className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-white/60 text-sm">Бухгалтер</Label>
                    <Input value={form.accountant} onChange={(e) => set("accountant", e.target.value)} placeholder="Петрова П.П." className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-gradient-to-r from-blue-600 to-violet-600"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Сохранить
                  </Button>
                  {saved && (
                    <span className="text-sm text-emerald-400 self-center">Сохранено!</span>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}
