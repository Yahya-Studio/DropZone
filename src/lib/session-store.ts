import type { SessionFileEntry, UploadedFileResult } from "./types";

const SESSION_FILES_KEY = "dropzone_session_files";
const LAST_RESULT_KEY = "dropzone_last_result";

export function saveUploadedResults(files: UploadedFileResult[]): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(LAST_RESULT_KEY, JSON.stringify(files));

    const existing = getSessionFiles();
    const newEntries: SessionFileEntry[] = files.map((f) => ({
      shareCode: f.shareCode,
      manageToken: f.manageToken,
      originalName: f.originalName,
      fileSize: f.fileSize,
      mimeType: f.mimeType,
      expiresAt: f.expiresAt,
      maxDownloads: f.maxDownloads,
      hasPassword: f.hasPassword,
      createdAt: f.createdAt,
    }));

    const merged = [
      ...newEntries,
      ...existing.filter(
        (e) => !newEntries.some((n) => n.shareCode === e.shareCode)
      ),
    ].slice(0, 50);

    localStorage.setItem(SESSION_FILES_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage quota errors
  }
}

export function getLastUploadedResults(): UploadedFileResult[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(LAST_RESULT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSessionFiles(): SessionFileEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSION_FILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function removeSessionFile(shareCode: string): void {
  if (typeof window === "undefined") return;
  try {
    const existing = getSessionFiles().filter((f) => f.shareCode !== shareCode);
    localStorage.setItem(SESSION_FILES_KEY, JSON.stringify(existing));
  } catch {
    // ignore
  }
}
