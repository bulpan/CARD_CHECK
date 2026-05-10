import nodemailer from "nodemailer";

import { env } from "@/env";

type SendMailParams = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

type ResendPayload = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html?: string;
};

function extractEmailAddress(input: string): string {
  const match = input.match(/<([^>]+)>/);
  return (match?.[1] || input).trim();
}

async function sendByResend(params: SendMailParams): Promise<boolean> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const fromEmail = (env.RESEND_FROM_EMAIL?.trim() || extractEmailAddress(env.MAIL_FROM)).toLowerCase();
  const payload: ResendPayload = {
    from: fromEmail,
    to: [params.to],
    subject: params.subject,
    text: params.text,
    ...(params.html ? { html: params.html } : {})
  };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Resend send failed (${response.status}): ${details || "no details"}`);
  }

  return true;
}

async function sendBySmtp(params: SendMailParams): Promise<boolean> {
  if (!env.SMTP_HOST) return false;

  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_SECURE,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS
          }
        : undefined
  });

  await transport.sendMail({
    from: env.MAIL_FROM,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html
  });

  return true;
}

export async function sendMail(params: SendMailParams): Promise<void> {
  if (await sendByResend(params)) return;
  if (await sendBySmtp(params)) return;

  console.log(
    [
      "[씀씀이 mail:dev]",
      "No RESEND_API_KEY or SMTP_HOST set. Logging email only.",
      `To: ${params.to}`,
      `Subject: ${params.subject}`,
      params.text
    ].join("\n")
  );
}
