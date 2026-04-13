import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser, getOrCreateCompany } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const employees = await prisma.employee.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
  })
  return NextResponse.json(employees)
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const body = await req.json()

  const emp = await prisma.employee.create({
    data: {
      name: body.name,
      pinfl: body.pinfl || "",
      position: body.position,
      salary: body.salary,
      hireDate: body.hireDate || new Date().toLocaleDateString("ru-RU"),
      type: body.type || "staff",
      companyId: company.id,
    },
  })
  return NextResponse.json(emp)
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  await prisma.employee.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
