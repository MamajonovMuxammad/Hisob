import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser, getOrCreateCompany } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const documents = await prisma.document.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(documents)
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const body = await req.json()

  const doc = await prisma.document.create({
    data: {
      type: body.type,
      name: body.name || body.title || "Документ",
      number: body.number || "",
      date: body.date || new Date().toLocaleDateString("ru-RU"),
      amount: body.amount || 0,
      content: body.content || body,
      companyId: company.id,
    },
  })
  return NextResponse.json(doc)
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  await prisma.document.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
