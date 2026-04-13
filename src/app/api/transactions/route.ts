import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser, getOrCreateCompany } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const transactions = await prisma.transaction.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(transactions)
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const body = await req.json()

  const tx = await prisma.transaction.create({
    data: {
      type: body.type,
      amount: body.amount,
      category: body.category,
      description: body.description || "",
      date: body.date || new Date().toLocaleDateString("ru-RU"),
      companyId: company.id,
      documentId: body.documentId || null,
    },
  })
  return NextResponse.json(tx)
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  await prisma.transaction.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
