import { NextResponse } from "next/server";
import { getFileByShareCode } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, toPublicFileInfo, verifySecret } from "@/lib/security";

export async function POST(
  request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await context.params;
  const ip = getClientIp(request);
  const rate = checkRateLimit(`verify:${ip}:${shareCode}`, 15, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many password attempts. Please wait." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as { password?: string };
    const password = typeof body.password === "string" ? body.password : "";

    const record = await getFileByShareCode(shareCode);
    if (!record) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "File not found." },
        { status: 404 }
      );
    }

    const info = toPublicFileInfo(record);
    if (info.isExpired) {
      return NextResponse.json(
        { error: "EXPIRED", message: "This link has expired." },
        { status: 410 }
      );
    }
    if (info.isLimitReached) {
      return NextResponse.json(
        { error: "LIMIT_REACHED", message: "Download limit reached." },
        { status: 410 }
      );
    }

    if (!record.passwordHash) {
      return NextResponse.json({ verified: true });
    }

    if (!password || !verifySecret(password, record.passwordHash)) {
      return NextResponse.json(
        { error: "INVALID_PASSWORD", message: "Incorrect password." },
        { status: 401 }
      );
    }

    return NextResponse.json({ verified: true });
  } catch (err) {
    console.error("Verify password error:", err);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Verification failed." },
      { status: 500 }
    );
  }
}
