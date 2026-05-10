import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export async function DELETE(_: Request, context: { params: Promise<{ cardId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cardId } = await context.params;
  if (!cardId) return NextResponse.json({ error: "Invalid card id" }, { status: 400 });

  const card = await prisma.card.findFirst({
    where: { id: cardId, userId: user.id },
    select: { id: true }
  });
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.$transaction([
    prisma.transaction.deleteMany({ where: { userId: user.id, cardId } }),
    prisma.card.delete({ where: { id: cardId } })
  ]);

  return NextResponse.json({ status: "ok" });
}
