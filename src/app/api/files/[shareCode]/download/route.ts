import { NextResponse } from "next/server";
import { claimFileDownload, getFileByShareCode } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, toPublicFileInfo, verifySecret } from "@/lib/security";
import { downloadObject } from "@/lib/storage";

async function handleDownload(
  request: Request,
  shareCode: string,
  providedPassword: string | null
) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`download:${ip}`, 30, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many download requests." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const existing = await getFileByShareCode(shareCode);
    if (!existing) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "File not found." },
        { status: 404 }
      );
    }

    const info = toPublicFileInfo(existing);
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

    if (existing.passwordHash) {
      if (
        !providedPassword ||
        !verifySecret(providedPassword, existing.passwordHash)
      ) {
        return NextResponse.json(
          { error: "INVALID_PASSWORD", message: "Valid password required." },
          { status: 401 }
        );
      }
    }

    const claimed = await claimFileDownload(shareCode);
    if (!claimed) {
      return NextResponse.json(
        {
          error: "UNAVAILABLE",
          message: "Link expired or download limit reached.",
        },
        { status: 410 }
      );
    }

    const buffer = await downloadObject(claimed.storagePath);
    const encodedName = encodeURIComponent(claimed.originalName);
    const asciiFallback = claimed.originalName.replace(/[^\x20-\x7E]/g, "_");

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": claimed.mimeType || "application/octet-stream",
        "Content-Length": String(buffer.byteLength),
        "Content-Disposition": `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedName}`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("Download error:", err);
    return NextResponse.json(
      { error: "DOWNLOAD_FAILED", message: "Failed to download file." },
      { status: 500 }
    );
  }
}

export async function GET(
  request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await context.params;
  const password = request.headers.get("x-file-password");
  return handleDownload(request, shareCode, password);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const { shareCode } = await context.params;
  let password: string | null = null;
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { password?: string };
      password = typeof body.password === "string" ? body.password : null;
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = await request.formData();
      const p = form.get("password");
      password = typeof p === "string" ? p : null;
    }
  } catch {
    password = null;
  }
  return handleDownload(request, shareCode, password);
}
