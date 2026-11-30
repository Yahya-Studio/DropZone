import { NextResponse } from "next/server";
import { deleteFileByShareCode, getFileByShareCode } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, toPublicFileInfo, verifySecret } from "@/lib/security";
import { deleteObject } from "@/lib/storage";

export async function GET(
  request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`meta:${ip}`, 60, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { shareCode } = await context.params;
    const record = await getFileByShareCode(shareCode);
    if (!record) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "File not found or has been deleted." },
        { status: 404 }
      );
    }

    return NextResponse.json({ file: toPublicFileInfo(record) });
  } catch (err) {
    console.error("Get file metadata error:", err);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to load file metadata." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ shareCode: string }> }
) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`delete:${ip}`, 30, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const { shareCode } = await context.params;
    let manageToken = request.headers.get("x-manage-token")?.trim() || "";

    if (!manageToken) {
      try {
        const body = (await request.json()) as { manageToken?: string };
        manageToken = body?.manageToken?.trim() || "";
      } catch {
        // ignore empty body
      }
    }

    if (!manageToken) {
      return NextResponse.json(
        { error: "UNAUTHORIZED", message: "Manage token is required." },
        { status: 401 }
      );
    }

    const record = await getFileByShareCode(shareCode);
    if (!record) {
      return NextResponse.json(
        { error: "NOT_FOUND", message: "File not found." },
        { status: 404 }
      );
    }

    if (!verifySecret(manageToken, record.manageTokenHash)) {
      return NextResponse.json(
        { error: "FORBIDDEN", message: "Invalid manage token." },
        { status: 403 }
      );
    }

    await deleteObject(record.storagePath);
    await deleteFileByShareCode(shareCode);

    return NextResponse.json({ deleted: true, shareCode });
  } catch (err) {
    console.error("Delete file error:", err);
    return NextResponse.json(
      { error: "DELETE_FAILED", message: "Failed to delete file." },
      { status: 500 }
    );
  }
}
