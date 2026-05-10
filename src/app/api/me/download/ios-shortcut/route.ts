import { NextResponse } from "next/server";
import { getCurrentUser } from "@/server/auth";
import { prisma } from "@/server/db";
import { attachmentDisposition } from "@/server/download";
import { getPublicBaseUrl } from "@/server/public-url";
import { generateIngestToken, sha256Hex } from "@/server/security";
import { buildCardServiceShortcut } from "@/server/shortcut";
import { signShortcut } from "@/server/shortcut-signing";

export const runtime = "nodejs";

function sanitizeFilename(input: string): string {
  return input.replace(/[^a-zA-Z0-9가-힣._-]+/g, "-").replace(/^-+|-+$/g, "") || "ios";
}

function shortcutSigningErrorResponse() {
  return new NextResponse(
    `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>단축어 다운로드 준비 중</title>
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: grid;
        place-items: center;
        background: #f7f4ec;
        color: #1f2a24;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      main {
        width: min(420px, calc(100vw - 40px));
        padding: 32px 24px;
        border: 1px solid rgba(47, 92, 75, 0.18);
        border-radius: 28px;
        background: rgba(255, 253, 247, 0.92);
        box-shadow: 0 24px 70px rgba(31, 42, 36, 0.14);
        text-align: center;
      }
      h1 { margin: 0 0 12px; font-size: 24px; letter-spacing: -0.04em; }
      p { margin: 0; color: #66736c; line-height: 1.65; font-size: 15px; }
      button {
        margin-top: 22px;
        border: 0;
        border-radius: 999px;
        padding: 13px 18px;
        background: #2f5c4b;
        color: white;
        font-weight: 800;
        font-size: 15px;
      }
    </style>
  </head>
  <body>
    <main>
      <h1>단축어 서명 서버 확인 중</h1>
      <p>개인별 전송 키가 들어간 단축어를 만드는 마지막 단계에서 Apple 단축어 서명이 실패했습니다. 잠시 후 다시 시도해주세요.</p>
      <button type="button" onclick="history.back()">돌아가기</button>
    </main>
  </body>
</html>`,
    {
      status: 503,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store"
      }
    }
  );
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(request.url);
  const deviceName = sanitizeFilename(url.searchParams.get("name")?.trim() || "AutoSmsAlim");
  const shortcutName = "AutoSmsAlim";
  const plaintext = generateIngestToken();

  const baseUrl = getPublicBaseUrl(request);
  const unsignedShortcutFile = buildCardServiceShortcut({
    shortcutName,
    apiUrl: `${baseUrl}/api/ingest`,
    bearerToken: plaintext
  });

  let shortcutFile: Buffer;
  try {
    shortcutFile = await signShortcut(unsignedShortcutFile);
  } catch (error) {
    console.error("iOS shortcut signing failed", error);
    return shortcutSigningErrorResponse();
  }

  await prisma.ingestToken.create({
    data: {
      userId: user.id,
      name: `iOS Shortcut: ${deviceName}`,
      tokenHash: sha256Hex(plaintext)
    }
  });

  const body = shortcutFile.buffer.slice(
    shortcutFile.byteOffset,
    shortcutFile.byteOffset + shortcutFile.byteLength
  ) as ArrayBuffer;

  return new NextResponse(body, {
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(shortcutFile.byteLength),
      "content-disposition": attachmentDisposition(
        "AutoSmsAlim.shortcut",
        "AutoSmsAlim.shortcut"
      ),
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}
