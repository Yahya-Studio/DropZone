import crypto from "node:crypto";
import path from "node:path";
import type { ExpirationOption, PublicFileInfo, SharedFileRecord } from "./types";

const BLOCKED_EXTENSIONS = new Set([
  ".exe",
  ".bat",
  ".cmd",
  ".sh",
  ".msi",
  ".dll",
  ".scr",
  ".vbs",
  ".ps1",
  ".com",
  ".pif",
  ".hta",
  ".jar",
]);

const BLOCKED_MIME_TYPES = new Set([
  "application/x-msdownload",
  "application/x-msdos-program",
  "application/x-sh",
  "application/x-bat",
]);

export function getMaxFileSizeBytes(): number {
  const mb = Number(process.env.MAX_FILE_SIZE_MB || "50");
  const safeMb = Number.isFinite(mb) && mb > 0 ? mb : 50;
  return safeMb * 1024 * 1024;
}

export function getMaxFilesPerUpload(): number {
  const count = Number(process.env.MAX_FILES_PER_UPLOAD || "10");
  return Number.isFinite(count) && count > 0 ? Math.min(count, 25) : 10;
}

export function generateShareCode(): string {
  return crypto.randomBytes(9).toString("base64url");
}

export function generateManageToken(): string {
  return crypto.randomBytes(24).toString("base64url");
}

export function hashSecret(secret: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(secret, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifySecret(secret: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(secret, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function sanitizeFilename(filename: string): string {
  const base = path.basename(filename).replace(/[\x00-\x1f\x7f<>:"/\\|?*]/g, "_").trim();
  if (!base) return "unnamed-file";
  return base.slice(0, 200);
}

export function validateUploadFile(file: { name: string; size: number; type: string }): {
  valid: boolean;
  errorCode?: "EMPTY_FILE" | "FILE_TOO_LARGE" | "BLOCKED_TYPE";
} {
  if (!file.size || file.size <= 0) {
    return { valid: false, errorCode: "EMPTY_FILE" };
  }
  if (file.size > getMaxFileSizeBytes()) {
    return { valid: false, errorCode: "FILE_TOO_LARGE" };
  }
  const ext = path.extname(file.name).toLowerCase();
  if (BLOCKED_EXTENSIONS.has(ext) || BLOCKED_MIME_TYPES.has(file.type.toLowerCase())) {
    return { valid: false, errorCode: "BLOCKED_TYPE" };
  }
  return { valid: true };
}

export function computeExpiresAt(option: ExpirationOption): Date {
  const now = Date.now();
  switch (option) {
    case "1h":
      return new Date(now + 60 * 60 * 1000);
    case "7d":
      return new Date(now + 7 * 24 * 60 * 60 * 1000);
    case "24h":
    default:
      return new Date(now + 24 * 60 * 60 * 1000);
  }
}

export function toPublicFileInfo(record: SharedFileRecord): PublicFileInfo {
  const now = Date.now();
  const expiresMs = new Date(record.expiresAt).getTime();
  const isExpired = Number.isNaN(expiresMs) || expiresMs <= now;
  const isLimitReached =
    record.maxDownloads !== null && record.downloadCount >= record.maxDownloads;

  return {
    id: record.id,
    originalName: record.originalName,
    fileSize: record.fileSize,
    mimeType: record.mimeType,
    shareCode: record.shareCode,
    hasPassword: Boolean(record.passwordHash),
    expiresAt: record.expiresAt,
    maxDownloads: record.maxDownloads,
    downloadCount: record.downloadCount,
    createdAt: record.createdAt,
    isExpired,
    isLimitReached,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
