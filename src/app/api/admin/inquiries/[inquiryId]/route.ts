import { NextResponse } from "next/server";

import { getCurrentAdmin } from "@/server/admin-auth";
import { prisma } from "@/server/db";

export const runtime = "nodejs";

const ALLOWED_STATUSES = new Set(["OPEN", "ANSWERED", "CLOSED"]);
const MAX_REPLY_LENGTH = 2000;

function cleanReply(value: unknown): string {
  return typeof value === "string" ? value.trim().slice(0, MAX_REPLY_LENGTH) : "";
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ inquiryId: string }> }
) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { inquiryId } = await params;
  const body = await request.json().catch(() => null);
  const reply = cleanReply(body?.reply);
  const requestedStatus = typeof body?.status === "string" ? body.status : "";
  const status = ALLOWED_STATUSES.has(requestedStatus) ? requestedStatus : reply ? "ANSWERED" : "OPEN";

  const inquiry = await prisma.supportInquiry.update({
    where: { id: inquiryId },
    data: {
      adminReply: reply || null,
      status,
      repliedAt: reply ? new Date() : null
    },
    select: {
      id: true,
      status: true,
      adminReply: true,
      repliedAt: true
    }
  });

  return NextResponse.json({
    inquiry: {
      id: inquiry.id,
      status: inquiry.status,
      admin_reply: inquiry.adminReply,
      replied_at: inquiry.repliedAt?.toISOString() ?? null
    }
  });
}
