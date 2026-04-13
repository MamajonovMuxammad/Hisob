import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const chats = await prisma.chat.findMany({
    where: { userId: user.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, updatedAt: true },
  })
  return NextResponse.json(chats)
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()

  const chat = await prisma.chat.create({
    data: {
      title: body.title || "Новый чат",
      messages: body.messages || [],
      userId: user.id,
    },
  })
  return NextResponse.json(chat)
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const body = await req.json()
  if (!body.id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const chat = await prisma.chat.update({
    where: { id: body.id },
    data: {
      title: body.title,
      messages: body.messages,
    },
  })
  return NextResponse.json(chat)
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  await prisma.chat.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
