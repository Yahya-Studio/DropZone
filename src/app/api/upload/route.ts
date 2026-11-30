import { NextResponse } from "next/server";
import { createFileRecord } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  computeExpiresAt,
  generateManageToken,
  generateShareCode,
  getClientIp,
  getMaxFileSizeBytes,
  getMaxFilesPerUpload,
  hashSecret,
  sanitizeFilename,
  toPublicFileInfo,
  validateUploadFile,
} from "@/lib/security";
import { deleteObject, uploadObject } from "@/lib/storage";
import type { ExpirationOption, UploadedFileResult } from "@/lib/types";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`upload:${ip}`, 20, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many upload requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const formData = await request.formData();
    const rawFiles = formData.getAll("files");
    const files = rawFiles.filter((item): item is File => item instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "NO_FILES", message: "No files were provided." },
        { status: 400 }
      );
    }

    const maxFiles = getMaxFilesPerUpload();
    if (files.length > maxFiles) {
      return NextResponse.json(
        {
          error: "TOO_MANY_FILES",
          message: `Maximum ${maxFiles} files allowed per upload.`,
        },
        { status: 400 }
      );
    }

    const expirationRaw = String(formData.get("expiration") || "24h");
    const expiration: ExpirationOption =
      expirationRaw === "1h" || expirationRaw === "24h" || expirationRaw === "7d"
        ? expirationRaw
        : "24h";

    const passwordRaw = formData.get("password");
    const password =
      typeof passwordRaw === "string" && passwordRaw.trim().length > 0
        ? passwordRaw.trim()
        : null;

    if (password && password.length > 128) {
      return NextResponse.json(
        { error: "INVALID_PASSWORD", message: "Password is too long." },
        { status: 400 }
      );
    }

    const maxDownloadsRaw = formData.get("maxDownloads");
    let maxDownloads: number | null = null;
    if (typeof maxDownloadsRaw === "string" && maxDownloadsRaw.trim() !== "") {
      const parsed = Number(maxDownloadsRaw);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 10000) {
        return NextResponse.json(
          {
            error: "INVALID_MAX_DOWNLOADS",
            message: "Max downloads must be an integer between 1 and 10000.",
          },
          { status: 400 }
        );
      }
      maxDownloads = parsed;
    }

    // Validate all files before uploading any
    const maxBytes = getMaxFileSizeBytes();
    for (const file of files) {
      const check = validateUploadFile({
        name: file.name,
        size: file.size,
        type: file.type,
      });
      if (!check.valid) {
        return NextResponse.json(
          {
            error: check.errorCode,
            fileName: file.name,
            maxSizeMb: Math.round(maxBytes / (1024 * 1024)),
            message: `File "${file.name}" failed validation (${check.errorCode}).`,
          },
          { status: 400 }
        );
      }
    }

    const expiresAt = computeExpiresAt(expiration);
    const passwordHash = password ? hashSecret(password) : null;
    const origin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      new URL(request.url).origin;

    const results: UploadedFileResult[] = [];

    for (const file of files) {
      const shareCode = generateShareCode();
      const manageToken = generateManageToken();
      const manageTokenHash = hashSecret(manageToken);
      const safeName = sanitizeFilename(file.name);
      const storagePath = `${shareCode}/${Date.now()}-${safeName}`;
      const mimeType = file.type || "application/octet-stream";

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      await uploadObject(storagePath, buffer, mimeType);

      try {
        const record = await createFileRecord({
          originalName: safeName,
          storagePath,
          fileSize: file.size,
          mimeType,
          shareCode,
          manageTokenHash,
          passwordHash,
          expiresAt,
          maxDownloads,
        });

        results.push({
          ...toPublicFileInfo(record),
          manageToken,
          shareUrl: `${origin}/f/${shareCode}`,
        });
      } catch (dbErr) {
        await deleteObject(storagePath).catch(() => undefined);
        throw dbErr;
      }
    }

    return NextResponse.json({ files: results }, { status: 201 });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json(
      { error: "UPLOAD_FAILED", message: "Failed to upload file(s)." },
      { status: 500 }
    );
  }
}
