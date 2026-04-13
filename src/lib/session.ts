import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function getCurrentUser() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  return session.user
}

export async function getOrCreateCompany(userId: string) {
  let company = await prisma.company.findUnique({ where: { userId } })
  if (!company) {
    company = await prisma.company.create({
      data: { userId },
    })
  }
  return company
}
