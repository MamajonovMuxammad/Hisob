import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUser, getOrCreateCompany } from "@/lib/session"

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  return NextResponse.json(company)
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const company = await getOrCreateCompany(user.id)
  const body = await req.json()

  const updated = await prisma.company.update({
    where: { id: company.id },
    data: {
      name: body.name ?? company.name,
      inn: body.inn ?? company.inn,
      oked: body.oked ?? company.oked,
      taxSystem: body.taxSystem ?? company.taxSystem,
      address: body.address ?? company.address,
      bank: body.bank ?? company.bank,
      account: body.account ?? company.account,
      director: body.director ?? company.director,
      accountant: body.accountant ?? company.accountant,
    },
  })

  return NextResponse.json(updated)
}
