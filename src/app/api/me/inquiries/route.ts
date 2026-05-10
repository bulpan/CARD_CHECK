import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";

export const runtime = "nodejs";

const MAX_SUBJECT_LENGTH = 80;
const MAX_MESSAGE_LENGTH = 2000;

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function serializeInquiry(inquiry: {
  id: string;
  subject: string;
  message: string;
  status: string;
  adminReply: string | null;
  repliedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: inquiry.id,
    subject: inquiry.subject,
    message: inquiry.message,
    status: inquiry.status,
    admin_reply: inquiry.adminReply,
    replied_at: inquiry.repliedAt?.toISOString() ?? null,
    created_at: inquiry.createdAt.toISOString(),
    updated_at: inquiry.updatedAt.toISOString()
  };
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const inquiries = await prisma.supportInquiry.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 10
  });

  return NextResponse.json({ inquiries: inquiries.map(serializeInquiry) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const subject = cleanText(body?.subject, MAX_SUBJECT_LENGTH) || "문의";
  const message = cleanText(body?.message, MAX_MESSAGE_LENGTH);

  if (message.length < 5) {
    return NextResponse.json({ error: "문의 내용을 5자 이상 입력해 주세요." }, { status: 400 });
  }

  const inquiry = await prisma.supportInquiry.create({
    data: {
      userId: user.id,
      subject,
      message
    }
  });

  return NextResponse.json({ inquiry: serializeInquiry(inquiry) }, { status: 201 });
}
