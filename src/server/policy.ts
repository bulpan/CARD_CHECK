import crypto from "node:crypto";

export const CURRENT_POLICY_VERSION = "2026-05-11-private-beta";

function normalizeCode(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function timingSafeEqualText(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.byteLength !== rightBuffer.byteLength) return false;
  return crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

export function isPublicSignupEnabled(): boolean {
  return process.env.ALLOW_PUBLIC_SIGNUP === "true";
}

export function getSignupInviteCode(): string | null {
  const code = normalizeCode(process.env.SIGNUP_INVITE_CODE);
  return code || null;
}

export function canSignupWithInviteCode(inviteCode: string | null | undefined): boolean {
  if (isPublicSignupEnabled()) return true;
  const configuredCode = getSignupInviteCode();
  const submittedCode = normalizeCode(inviteCode);
  if (!configuredCode || !submittedCode) return false;
  return timingSafeEqualText(configuredCode, submittedCode);
}

export function hasCurrentPolicyConsent(user: {
  policyAcceptedAt?: Date | null;
  policyAcceptedVersion?: string | null;
}): boolean {
  return Boolean(user.policyAcceptedAt && user.policyAcceptedVersion === CURRENT_POLICY_VERSION);
}
