function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  APP_URL: process.env.APP_URL ?? process.env.NEXTAUTH_URL ?? "http://localhost:3020",
  NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? process.env.APP_URL ?? "http://localhost:3020",
  DATABASE_URL: requireEnv("DATABASE_URL"),
  MAIL_FROM: process.env.MAIL_FROM ?? "씀씀이 <no-reply@localhost>",
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
  SMTP_HOST: process.env.SMTP_HOST,
  SMTP_PORT: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined,
  SMTP_SECURE: process.env.SMTP_SECURE === "true",
  SMTP_USER: process.env.SMTP_USER,
  SMTP_PASS: process.env.SMTP_PASS,
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN
};
