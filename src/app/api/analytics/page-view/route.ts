import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { checkRateLimit } from "@/server/rate-limit";

function clampText(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLength);
}

function getClientKey(request: Request, visitorId: string | null): string {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return `page-view:${visitorId ?? ip}`;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const path = clampText(body?.path, 512);
  const visitorId = clampText(body?.visitor_id, 128);
  const referrer = clampText(body?.referrer, 512);

  if (!path || !path.startsWith("/")) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const rateLimit = checkRateLimit({
    key: getClientKey(request, visitorId),
    limit: 120,
    windowMs: 60 * 1000
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const user = await getCurrentUser();
  await prisma.pageView.create({
    data: {
      userId: user?.id ?? null,
      path,
      referrer,
      visitorId,
      userAgent: clampText(request.headers.get("user-agent"), 512)
    }
  });

  return NextResponse.json({ status: "ok" });
}
