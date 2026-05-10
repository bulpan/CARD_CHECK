import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { ensureCardCurrentCycle } from "@/server/card-periods";
import { prisma } from "@/server/db";

export async function PATCH(request: Request, context: { params: Promise<{ transactionId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { transactionId } = await context.params;
  if (!transactionId) return NextResponse.json({ error: "Invalid transaction id" }, { status: 400 });

  const body = await request.json().catch(() => null);
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId: user.id },
    include: {
      card: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });
  if (!transaction) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: { isExcluded?: boolean; cardId?: string | null; memo?: string | null } = {};

  if (typeof body?.is_excluded === "boolean") {
    data.isExcluded = body.is_excluded;
  }

  if (typeof body?.memo === "string") {
    const memo = body.memo.trim();
    data.memo = memo.length > 0 ? memo.slice(0, 300) : null;
  }

  if (typeof body?.card_id === "string") {
    const nextCardId = body.card_id.trim();
    if (!nextCardId) {
      return NextResponse.json({ error: "옮길 예산 항목을 선택해 주세요." }, { status: 400 });
    }

    if (nextCardId !== transaction.cardId) {
      const targetCard = await prisma.card.findFirst({
        where: {
          id: nextCardId,
          userId: user.id,
          isActive: true
        }
      });
      if (!targetCard) {
        return NextResponse.json({ error: "이동할 예산 항목을 찾지 못했어요." }, { status: 404 });
      }

      const currentTargetCard = await ensureCardCurrentCycle(targetCard);
      data.cardId = currentTargetCard.id;
      if (typeof body?.is_excluded !== "boolean") {
        data.isExcluded = false;
      }
    }
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No valid fields" }, { status: 400 });
  }

  const updatedTransaction = await prisma.transaction.update({
    where: { id: transactionId },
    data,
    include: {
      card: {
        select: {
          id: true,
          name: true
        }
      }
    }
  });

  return NextResponse.json({ transaction: updatedTransaction });
}
