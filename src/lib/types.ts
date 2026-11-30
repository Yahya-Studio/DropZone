export type ExpirationOption = "1h" | "24h" | "7d";

export interface SharedFileRecord {
  id: string;
  originalName: string;
  storagePath: string;
  fileSize: number;
  mimeType: string;
  shareCode: string;
  manageTokenHash: string;
  passwordHash: string | null;
  expiresAt: string;
  maxDownloads: number | null;
  downloadCount: number;
  createdAt: string;
}

export interface PublicFileInfo {
  id: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  shareCode: string;
  hasPassword: boolean;
  expiresAt: string;
  maxDownloads: number | null;
  downloadCount: number;
  createdAt: string;
  isExpired: boolean;
  isLimitReached: boolean;
}

export interface UploadedFileResult extends PublicFileInfo {
  manageToken: string;
  shareUrl: string;
}

export interface SessionFileEntry {
  shareCode: string;
  manageToken: string;
  originalName: string;
  fileSize: number;
  mimeType: string;
  expiresAt: string;
  maxDownloads: number | null;
  hasPassword: boolean;
  createdAt: string;
}
