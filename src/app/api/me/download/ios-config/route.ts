import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { attachmentDisposition } from "@/server/download";
import { getPublicBaseUrl } from "@/server/public-url";
import { generateIngestToken, sha256Hex } from "@/server/security";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const name = url.searchParams.get("name")?.trim() || "ios";

  const plaintext = generateIngestToken();
  const tokenHash = sha256Hex(plaintext);

  await prisma.ingestToken.create({
    data: {
      userId: user.id,
      name,
      tokenHash
    }
  });

  const payload = {
    title: "씀씀이 iOS Setup",
    ingest: {
      url: `${getPublicBaseUrl(request)}/api/ingest`,
      authorization: `Bearer ${plaintext}`
    },
    body_example: {
      raw_text: "[Web발신] 신한카드(560) 승인 12,500원(일시불)04/22 11:09 ..."
    },
    notes: [
      "이 파일은 '연동키(전송 키)'를 포함합니다. 유출되면 대시보드에서 새 키를 발급해 교체하세요.",
      "iOS 단축어(Shortcuts)에서는 'Get Contents of URL' 액션으로 POST 요청을 보내면 됩니다."
    ]
  };

  const filename = `sseum-sseum-ios-${name}.json`;
  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": attachmentDisposition("sseum-sseum-ios.json", filename),
      "cache-control": "no-store"
    }
  });
}
