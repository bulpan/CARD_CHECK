import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const DEFAULT_DOCKER_SIGNER_URL = "http://host.docker.internal:3031/sign";

async function signWithMacShortcuts(unsignedShortcut: Buffer): Promise<Buffer> {
  const dir = await mkdtemp(join(tmpdir(), "card-shortcut-sign-"));
  const input = join(dir, "input.shortcut");
  const output = join(dir, "output.shortcut");

  try {
    await writeFile(input, unsignedShortcut);
    await execFileAsync("/usr/bin/shortcuts", [
      "sign",
      "--mode",
      "anyone",
      "--input",
      input,
      "--output",
      output
    ]);
    return await readFile(output);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function signWithRemoteService(unsignedShortcut: Buffer): Promise<Buffer> {
  const signerUrl = process.env.SHORTCUT_SIGNER_URL || DEFAULT_DOCKER_SIGNER_URL;
  const headers: HeadersInit = {
    "content-type": "application/octet-stream"
  };
  if (process.env.SHORTCUT_SIGNER_SECRET) {
    headers["x-shortcut-signer-secret"] = process.env.SHORTCUT_SIGNER_SECRET;
  }

  const response = await fetch(signerUrl, {
    method: "POST",
    headers,
    body: unsignedShortcut.buffer.slice(
      unsignedShortcut.byteOffset,
      unsignedShortcut.byteOffset + unsignedShortcut.byteLength
    ) as ArrayBuffer
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Shortcut signer failed: ${response.status}${detail ? ` ${detail}` : ""}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

export async function signShortcut(unsignedShortcut: Buffer): Promise<Buffer> {
  if (process.platform === "darwin") {
    return signWithMacShortcuts(unsignedShortcut);
  }

  return signWithRemoteService(unsignedShortcut);
}
