import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser, getOrCreateCompany } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const deadlines = await prisma.deadline.findMany({
    where: { companyId: company.id },
    orderBy: { date: "asc" },
  })
  return NextResponse.json(deadlines)
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const body = await req.json()

  const dl = await prisma.deadline.create({
    data: {
      title: body.title,
      date: body.date,
      category: body.category || "custom",
      description: body.description || "",
      companyId: company.id,
    },
  })
  return NextResponse.json(dl)
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  if (!body.id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const dl = await prisma.deadline.update({
    where: { id: body.id },
    data: {
      title: body.title,
      date: body.date,
      category: body.category,
      description: body.description,
      done: body.done,
    },
  })
  return NextResponse.json(dl)
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  await prisma.deadline.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
