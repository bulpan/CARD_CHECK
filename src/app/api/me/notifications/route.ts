import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await prisma.notificationSettings.findUnique({
    where: { userId: user.id },
    select: { telegramEnabled: true, telegramChatId: true }
  });

  return NextResponse.json({
    telegram_enabled: settings?.telegramEnabled ?? false,
    telegram_chat_id: settings?.telegramChatId ?? null
  });
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const telegramEnabled = Boolean(body?.telegram_enabled);
  const telegramChatId = typeof body?.telegram_chat_id === "string" ? body.telegram_chat_id.trim() : "";

  const updated = await prisma.notificationSettings.upsert({
    where: { userId: user.id },
    create: {
      userId: user.id,
      telegramEnabled,
      telegramChatId: telegramChatId || null
    },
    update: {
      telegramEnabled,
      telegramChatId: telegramChatId || null
    },
    select: { telegramEnabled: true, telegramChatId: true }
  });

  return NextResponse.json({
    telegram_enabled: updated.telegramEnabled,
    telegram_chat_id: updated.telegramChatId
  });
}
