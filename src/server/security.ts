import crypto from "node:crypto";

export function sha256Hex(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function md5Hex(input: string): string {
  return crypto.createHash("md5").update(input, "utf8").digest("hex");
}

export function generateIngestToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function generateUrlToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}
