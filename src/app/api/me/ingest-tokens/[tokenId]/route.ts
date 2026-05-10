import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export async function DELETE(_: Request, context: { params: Promise<{ tokenId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tokenId } = await context.params;
  if (!tokenId) return NextResponse.json({ error: "Invalid token id" }, { status: 400 });

  const updated = await prisma.ingestToken.updateMany({
    where: {
      id: tokenId,
      userId: user.id,
      revokedAt: null
    },
    data: {
      revokedAt: new Date()
    }
  });

  if (updated.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ status: "ok" });
}
