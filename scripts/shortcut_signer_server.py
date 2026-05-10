from __future__ import annotations

import http.server
import os
import subprocess
import tempfile
import time
from pathlib import Path


HOST = os.environ.get("SHORTCUT_SIGNER_HOST", "0.0.0.0")
PORT = int(os.environ.get("SHORTCUT_SIGNER_PORT", "3031"))
SECRET = os.environ.get("SHORTCUT_SIGNER_SECRET", "")
MAX_BYTES = int(os.environ.get("SHORTCUT_SIGNER_MAX_BYTES", str(256 * 1024)))
SIGN_RETRIES = max(1, int(os.environ.get("SHORTCUT_SIGNER_RETRIES", "8")))
SIGN_RETRY_DELAY_SECONDS = float(os.environ.get("SHORTCUT_SIGNER_RETRY_DELAY_SECONDS", "1.5"))
FALLBACK_SIGN_MODE = os.environ.get("SHORTCUT_SIGNER_FALLBACK_MODE", "people-who-know-me")


def allowed_remote_address(address: str) -> bool:
    return (
        address in {"127.0.0.1", "::1", "::ffff:127.0.0.1"}
        or address.startswith("192.168.65.")
        or address.startswith("::ffff:192.168.65.")
    )


def sign_shortcut(unsigned_shortcut: bytes) -> bytes:
    with tempfile.TemporaryDirectory(prefix="card-shortcut-sign-") as directory:
        input_path = Path(directory) / "input.shortcut"
        output_path = Path(directory) / "output.shortcut"
        input_path.write_bytes(unsigned_shortcut)
        last_detail = "Shortcut signing failed"
        for attempt in range(SIGN_RETRIES):
            if output_path.exists():
                output_path.unlink()

            result = subprocess.run(
                [
                    "/usr/bin/shortcuts",
                    "sign",
                    "--mode",
                    "anyone",
                    "--input",
                    str(input_path),
                    "--output",
                    str(output_path),
                ],
                check=False,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            if result.returncode == 0 and output_path.exists():
                return output_path.read_bytes()

            last_detail = (result.stderr or result.stdout or b"Shortcut signing failed").decode(errors="replace").strip()
            print(
                f"Shortcut signing failed attempt {attempt + 1}/{SIGN_RETRIES}: {last_detail}",
                flush=True,
            )
            if attempt + 1 < SIGN_RETRIES:
                time.sleep(SIGN_RETRY_DELAY_SECONDS * (attempt + 1))

        if FALLBACK_SIGN_MODE:
            if output_path.exists():
                output_path.unlink()

            print(
                f"Shortcut public signing failed after {SIGN_RETRIES} attempts. "
                f"Trying fallback mode: {FALLBACK_SIGN_MODE}",
                flush=True,
            )
            subprocess.run(
                [
                    "/usr/bin/shortcuts",
                    "sign",
                    "--mode",
                    FALLBACK_SIGN_MODE,
                    "--input",
                    str(input_path),
                    "--output",
                    str(output_path),
                ],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            return output_path.read_bytes()

        raise RuntimeError(last_detail)


class ShortcutSignerHandler(http.server.BaseHTTPRequestHandler):
    server_version = "CardShortcutSigner/1.0"

    def log_message(self, format: str, *args: object) -> None:
        print(f"{self.client_address[0]} - {format % args}", flush=True)

    def send_json(self, status: int, message: str) -> None:
        payload = f'{{"error":"{message}"}}'.encode()
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_POST(self) -> None:
        try:
            if self.path != "/sign":
                self.send_json(404, "Not found")
                return

            if not allowed_remote_address(self.client_address[0]):
                self.send_json(403, "Forbidden")
                return

            if SECRET and self.headers.get("x-shortcut-signer-secret") != SECRET:
                self.send_json(401, "Unauthorized")
                return

            content_length = int(self.headers.get("content-length") or "0")
            if content_length <= 0 or content_length > MAX_BYTES:
                self.send_json(413, f"payload too large. max={MAX_BYTES}")
                return

            unsigned_shortcut = self.rfile.read(content_length)
            if not unsigned_shortcut.startswith(b"bplist00"):
                self.send_json(400, "Expected unsigned bplist shortcut")
                return

            signed_shortcut = sign_shortcut(unsigned_shortcut)
            self.send_response(200)
            self.send_header("content-type", "application/x-shortcut")
            self.send_header("content-length", str(len(signed_shortcut)))
            self.send_header("cache-control", "no-store")
            self.send_header("x-content-type-options", "nosniff")
            self.end_headers()
            self.wfile.write(signed_shortcut)
        except subprocess.CalledProcessError as error:
            detail = (error.stderr or error.stdout or b"Shortcut signing failed").decode(errors="replace").strip()
            self.send_json(500, detail[:800].replace('"', "'"))
        except Exception as error:
            self.send_json(500, str(error).replace('"', "'"))


def main() -> None:
    server = http.server.ThreadingHTTPServer((HOST, PORT), ShortcutSignerHandler)
    print(f"Shortcut signer listening on http://{HOST}:{PORT}/sign", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
