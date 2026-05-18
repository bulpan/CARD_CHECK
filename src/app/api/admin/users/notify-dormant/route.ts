import { NextResponse } from "next/server";

import { getCurrentAdmin } from "@/server/admin-auth";
import { prisma } from "@/server/db";
import { env } from "@/env";
import { sendMail } from "@/server/mail";
import { getDormantSignupUserWhere } from "@/server/user-cleanup";

function renderDormantNoticeEmail(appUrl: string): { text: string; html: string } {
  const text = [
    "안녕하세요. 씀씀이 운영자입니다.",
    "",
    "씀씀이는 공개 가입 서비스가 아니라 개인 운영 베타 도구로 전환되었습니다.",
    "가입 후 예산 항목이나 문자 반영 내역이 없는 계정은 개인정보 최소 보관 원칙에 따라 정리할 예정입니다.",
    "",
    "계속 이용을 원하시면 로그인 후 개정 약관과 개인정보처리방침에 동의해 주세요.",
    "이용을 원하지 않으시면 별도 조치 없이 계정이 정리될 수 있습니다.",
    "",
    appUrl,
    "",
    "감사합니다."
  ].join("\n");

  const html = `
    <!doctype html>
    <html lang="ko">
      <body style="margin:0;padding:0;background:#f1f6f3;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;background:#f1f6f3;">
          <tr>
            <td align="center">
              <table role="presentation" width="620" cellspacing="0" cellpadding="0" style="width:100%;max-width:620px;background:#fff;border:1px solid #dbe7df;border-radius:18px;overflow:hidden;">
                <tr>
                  <td style="padding:28px 30px;background:#172033;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
                    <div style="font-size:12px;font-weight:800;letter-spacing:.08em;">씀씀이</div>
                    <h1 style="margin:12px 0 0;font-size:26px;line-height:1.35;">개인 운영 베타 전환 안내</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:28px 30px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#24354a;">
                    <p style="margin:0;font-size:16px;line-height:1.75;">
                      씀씀이는 공개 가입 서비스가 아니라 개인 운영 베타 도구로 전환되었습니다. 가입 후 예산 항목이나
                      문자 반영 내역이 없는 계정은 개인정보 최소 보관 원칙에 따라 정리할 예정입니다.
                    </p>
                    <p style="margin:16px 0 0;font-size:15px;line-height:1.7;color:#4b5c72;">
                      계속 이용을 원하시면 로그인 후 개정 약관과 개인정보처리방침에 동의해 주세요.
                      이용을 원하지 않으시면 별도 조치 없이 계정이 정리될 수 있습니다.
                    </p>
                    <a href="${appUrl}" style="display:inline-block;margin-top:22px;padding:13px 18px;border-radius:12px;background:#1f6f5c;color:#fff;text-decoration:none;font-size:15px;font-weight:800;">
                      씀씀이 확인하기
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  return { text, html };
}

export async function POST() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const users = await prisma.user.findMany({
    where: {
      ...getDormantSignupUserWhere(),
      email: { not: null }
    },
    select: { email: true }
  });
  const appUrl = env.APP_URL.replace(/\/+$/, "");
  const template = renderDormantNoticeEmail(appUrl);
  const errors: string[] = [];

  for (const user of users) {
    if (!user.email) continue;
    try {
      await sendMail({
        to: user.email,
        subject: "씀씀이 개인 운영 베타 전환 안내",
        text: template.text,
        html: template.html
      });
    } catch (error) {
      errors.push(`${user.email}: ${error instanceof Error ? error.message : "메일 발송 실패"}`);
    }
  }

  return NextResponse.json({
    status: errors.length > 0 ? "partial" : "ok",
    sent_count: users.length - errors.length,
    error_count: errors.length,
    errors
  });
}
