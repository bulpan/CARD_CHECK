import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { attachmentDisposition } from "@/server/download";
import { getPublicBaseUrl } from "@/server/public-url";
import { generateIngestToken, sha256Hex } from "@/server/security";

function sanitizeFilename(input: string): string {
  return input.replace(/[^a-zA-Z0-9가-힣._-]+/g, "-").replace(/^-+|-+$/g, "") || "android";
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const deviceName = sanitizeFilename(url.searchParams.get("name")?.trim() || "Android");
  const plaintext = generateIngestToken();

  await prisma.ingestToken.create({
    data: {
      userId: user.id,
      name: `Android Automation: ${deviceName}`,
      tokenHash: sha256Hex(plaintext)
    }
  });

  const payload = {
    title: "씀씀이 Android Setup",
    device_name: deviceName,
    request: {
      method: "POST",
      url: `${getPublicBaseUrl(request)}/api/ingest`,
      headers: {
        Authorization: `Bearer ${plaintext}`,
        "Content-Type": "application/json"
      },
      json_body: {
        raw_text: "{sms_body}"
      }
    },
    macrodroid: {
      trigger: "SMS Received",
      action: "HTTP Request",
      body_template: "{\"raw_text\":\"[sms_message]\"}"
    },
    tasker: {
      profile: "Received Text",
      action: "HTTP Post",
      body_template: "{\"raw_text\":\"%SMSRB\"}"
    },
    notes: [
      "이 파일은 전송 키를 포함합니다. 유출되면 대시보드에서 해당 키를 폐기하세요.",
      "앱마다 SMS 본문 변수명이 다르므로 raw_text 값만 실제 SMS 본문 변수로 바꾸면 됩니다."
    ]
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": attachmentDisposition(
        "sseum-sseum-android.json",
        `sseum-sseum-${deviceName}.android.json`
      ),
      "cache-control": "no-store"
    }
  });
}
