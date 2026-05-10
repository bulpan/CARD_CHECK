import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { generateIngestToken, sha256Hex } from "@/server/security";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tokens = await prisma.ingestToken.findMany({
    where: { userId: user.id, revokedAt: null },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, createdAt: true, lastUsedAt: true }
  });

  return NextResponse.json({ tokens });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const name = typeof body?.name === "string" ? body.name.trim() : null;

  const plaintext = generateIngestToken();
  const tokenHash = sha256Hex(plaintext);

  const created = await prisma.ingestToken.create({
    data: {
      userId: user.id,
      name: name || null,
      tokenHash
    },
    select: { id: true, createdAt: true }
  });

  return NextResponse.json({
    token: plaintext,
    token_id: created.id,
    created_at: created.createdAt
  });
}
