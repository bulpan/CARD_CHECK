import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    service: "sseum-sseum",
    time: new Date().toISOString()
  });
}
