import { env } from "@/env";
import { prisma } from "@/server/db";
import { sendMail } from "@/server/mail";
import { hashPassword } from "@/server/password";
import { generateUrlToken, sha256Hex } from "@/server/security";

const EMAIL_TOKEN_TTL_MS = 1000 * 60 * 60 * 24;
const PASSWORD_RESET_TTL_MS = 1000 * 60 * 30;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function appUrl(path: string): string {
  return `${env.APP_URL.replace(/\/+$/, "")}${path}`;
}

function htmlEscape(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type ActionEmailTemplateParams = {
  preheader: string;
  badge: string;
  title: string;
  description: string;
  actionLabel: string;
  actionUrl: string;
  validityLabel: string;
  notice: string;
};

function renderActionEmailTemplate(params: ActionEmailTemplateParams): string {
  const preheader = htmlEscape(params.preheader);
  const badge = htmlEscape(params.badge);
  const title = htmlEscape(params.title);
  const description = htmlEscape(params.description);
  const actionLabel = htmlEscape(params.actionLabel);
  const actionUrl = htmlEscape(params.actionUrl);
  const validityLabel = htmlEscape(params.validityLabel);
  const notice = htmlEscape(params.notice);

  return `
    <!doctype html>
    <html lang="ko">
      <body style="margin:0;padding:0;background:#eef3fb;">
        <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
          ${preheader}
        </div>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#eef3fb;padding:28px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="620" cellspacing="0" cellpadding="0" style="width:100%;max-width:620px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #d8e1ef;">
                <tr>
                  <td style="background:linear-gradient(135deg,#172033 0%,#2f63d7 100%);padding:28px 32px;">
                    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#ffffff;font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;opacity:0.9;">
                      씀씀이
                    </div>
                    <h1 style="margin:12px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:28px;line-height:1.35;color:#ffffff;font-weight:800;">
                      ${title}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px 32px 10px;">
                    <span style="display:inline-block;padding:7px 12px;border-radius:999px;background:#ebf2ff;color:#2f63d7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:700;">
                      ${badge}
                    </span>
                    <p style="margin:16px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:16px;line-height:1.75;color:#24354a;">
                      ${description}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:22px 32px 6px;">
                    <a href="${actionUrl}" style="display:inline-block;padding:14px 22px;border-radius:12px;background:#172033;color:#ffffff;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:800;">
                      ${actionLabel}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 32px 0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7faff;border:1px solid #dbe7ff;border-radius:12px;">
                      <tr>
                        <td style="padding:14px 16px;">
                          <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.65;color:#38506b;">
                            ⏱ ${validityLabel}<br />
                            🔒 보안을 위해 링크는 1회만 사용할 수 있습니다.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="padding:16px 32px 0;">
                    <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;font-weight:700;color:#5b6f86;">
                      버튼이 열리지 않으면 아래 주소를 복사해 브라우저에 붙여 넣어 주세요.
                    </p>
                    <p style="margin:0;padding:12px;border-radius:10px;background:#f3f7fc;border:1px solid #e0e8f4;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,'Courier New',monospace;font-size:12px;line-height:1.5;color:#30455f;word-break:break-all;">
                      ${actionUrl}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 32px 30px;">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.65;color:#60758e;">
                      ${notice}
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:18px 32px;background:#f8fbff;border-top:1px solid #e4ecf7;">
                    <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#7a8ea7;">
                      © ${new Date().getFullYear()} 씀씀이 · 스마트 소비 예산 관리
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

export async function createEmailVerificationToken(userId: string, email: string): Promise<string> {
  const token = generateUrlToken();
  const now = new Date();

  await prisma.emailVerificationToken.updateMany({
    where: {
      userId,
      usedAt: null,
      expiresAt: { gt: now }
    },
    data: { usedAt: now }
  });

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      email,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(Date.now() + EMAIL_TOKEN_TTL_MS)
    }
  });

  return token;
}

export async function sendVerificationEmail(email: string, token: string): Promise<void> {
  const verificationUrl = appUrl(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
  const subject = "씀씀이 이메일 인증";
  const text = [
    "안녕하세요, 씀씀이 팀입니다.",
    "",
    "아래 링크를 열어 이메일 인증을 완료해 주세요.",
    "인증이 완료되면 항목별 예산 대시보드를 바로 사용할 수 있습니다.",
    "",
    verificationUrl,
    "",
    "이 링크는 24시간 동안 유효하며 1회만 사용할 수 있습니다.",
    "본인이 요청하지 않았다면 이 메일을 무시해 주세요."
  ].join("\n");

  await sendMail({
    to: email,
    subject,
    text,
    html: renderActionEmailTemplate({
      preheader: "씀씀이 가입을 완료하려면 이메일 인증을 진행해 주세요.",
      badge: "이메일 인증",
      title: "계정 인증을 완료해 주세요",
      description:
        "안녕하세요, 씀씀이 팀입니다. 가입을 마무리하려면 아래 버튼으로 이메일 인증을 완료해 주세요. 인증이 끝나면 예산 항목별 잔여 금액과 소비 흐름을 바로 확인할 수 있습니다.",
      actionLabel: "이메일 인증하기",
      actionUrl: verificationUrl,
      validityLabel: "이 링크는 발송 후 24시간 동안 유효합니다.",
      notice: "본인이 요청하지 않았다면 별도 조치 없이 이 메일을 무시해 주세요."
    })
  });
}

export async function verifyEmailToken(token: string): Promise<
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" }
> {
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash: sha256Hex(token) },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true
    }
  });

  if (!record) return { ok: false, reason: "invalid" };
  if (record.usedAt) return { ok: false, reason: "used" };
  if (record.expiresAt <= new Date()) return { ok: false, reason: "expired" };

  const now = new Date();
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { emailVerifiedAt: now }
    }),
    prisma.emailVerificationToken.update({
      where: { id: record.id },
      data: { usedAt: now }
    })
  ]);

  return { ok: true, userId: record.userId };
}

export async function createPasswordResetToken(userId: string): Promise<string> {
  const token = generateUrlToken();

  await prisma.passwordResetToken.create({
    data: {
      userId,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS)
    }
  });

  return token;
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const resetUrl = appUrl(`/reset-password?token=${encodeURIComponent(token)}`);
  const subject = "씀씀이 비밀번호 재설정";
  const text = [
    "안녕하세요, 씀씀이 팀입니다.",
    "",
    "아래 링크를 열어 새 비밀번호를 설정해 주세요.",
    "",
    resetUrl,
    "",
    "이 링크는 30분 동안 유효하며 1회만 사용할 수 있습니다.",
    "본인이 요청하지 않았다면 이 메일을 무시해 주세요."
  ].join("\n");

  await sendMail({
    to: email,
    subject,
    text,
    html: renderActionEmailTemplate({
      preheader: "씀씀이 비밀번호 재설정 링크를 보내드렸습니다.",
      badge: "보안 알림",
      title: "비밀번호를 다시 설정해 주세요",
      description:
        "계정 보안을 위해 비밀번호 재설정 요청을 접수했습니다. 아래 버튼에서 새 비밀번호를 설정하면 즉시 기존 세션이 종료되고 새 비밀번호로 다시 로그인할 수 있습니다.",
      actionLabel: "비밀번호 재설정",
      actionUrl: resetUrl,
      validityLabel: "이 링크는 발송 후 30분 동안 유효합니다.",
      notice: "본인이 요청하지 않았다면 계정은 안전합니다. 메일을 무시하고 비밀번호 변경을 진행하지 않아도 됩니다."
    })
  });
}

export async function resetPasswordWithToken(token: string, password: string): Promise<
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" | "expired" | "used" }
> {
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: sha256Hex(token) },
    select: {
      id: true,
      userId: true,
      expiresAt: true,
      usedAt: true
    }
  });

  if (!record) return { ok: false, reason: "invalid" };
  if (record.usedAt) return { ok: false, reason: "used" };
  if (record.expiresAt <= new Date()) return { ok: false, reason: "expired" };

  const passwordHash = await hashPassword(password);
  const now = new Date();

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash }
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: now }
    }),
    prisma.session.deleteMany({
      where: { userId: record.userId }
    })
  ]);

  return { ok: true, userId: record.userId };
}
