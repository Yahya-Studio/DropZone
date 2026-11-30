import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const index = Math.min(i, sizes.length - 1);
  return `${parseFloat((bytes / Math.pow(k, index)).toFixed(dm))} ${sizes[index]}`;
}

export function formatRemainingTime(
  expiresAtIso: string,
  locale: "ar" | "en"
): { label: string; expired: boolean } {
  const diffMs = new Date(expiresAtIso).getTime() - Date.now();
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return {
      label: locale === "ar" ? "منتهي الصلاحية" : "Expired",
      expired: true,
    };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (locale === "ar") {
    if (days > 0) return { label: `${days} يوم و ${hours} ساعة`, expired: false };
    if (hours > 0) return { label: `${hours} ساعة و ${minutes} دقيقة`, expired: false };
    return { label: `${Math.max(1, minutes)} دقيقة`, expired: false };
  }

  if (days > 0) return { label: `${days}d ${hours}h left`, expired: false };
  if (hours > 0) return { label: `${hours}h ${minutes}m left`, expired: false };
  return { label: `${Math.max(1, minutes)}m left`, expired: false };
}

export function getFileTypeLabel(mimeType: string, fileName: string): string {
  const ext = fileName.split(".").pop()?.toUpperCase();
  if (ext && ext.length <= 5 && ext !== fileName.toUpperCase()) {
    return ext;
  }
  if (mimeType.startsWith("image/")) return "IMAGE";
  if (mimeType.startsWith("video/")) return "VIDEO";
  if (mimeType.startsWith("audio/")) return "AUDIO";
  if (mimeType.includes("pdf")) return "PDF";
  if (mimeType.includes("zip") || mimeType.includes("archive")) return "ARCHIVE";
  return "FILE";
}
