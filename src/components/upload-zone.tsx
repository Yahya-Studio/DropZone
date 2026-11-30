"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Clock,
  CloudUpload,
  Eye,
  EyeOff,
  File as FileIcon,
  Hash,
  Lock,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/components/providers/app-provider";
import { saveUploadedResults } from "@/lib/session-store";
import type { ExpirationOption, UploadedFileResult } from "@/lib/types";
import { cn, formatBytes, getFileTypeLabel } from "@/lib/utils";

const MAX_FILES = 10;
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const BLOCKED_EXTS = new Set([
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

export function UploadZone() {
  const router = useRouter();
  const { t } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [expiration, setExpiration] = useState<ExpirationOption>("24h");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [maxDownloads, setMaxDownloads] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (incoming: FileList | File[]) => {
    setError(null);
    const list = Array.from(incoming);
    if (list.length === 0) return;

    const combined = [...files];
    for (const file of list) {
      if (combined.length >= MAX_FILES) {
        setError(t.home.errorTooMany);
        break;
      }
      if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
        setError(t.home.errorFileTooLarge);
        continue;
      }
      const dotIdx = file.name.lastIndexOf(".");
      const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : "";
      if (BLOCKED_EXTS.has(ext)) {
        setError(t.home.errorBlockedType);
        continue;
      }
      const duplicate = combined.some(
        (f) => f.name === file.name && f.size === file.size
      );
      if (!duplicate) {
        combined.push(file);
      }
    }
    setFiles(combined);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setError(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (uploading) return;
    addFiles(e.dataTransfer.files);
  };

  const handleUpload = () => {
    if (files.length === 0) {
      setError(t.home.errorEmpty);
      return;
    }

    setError(null);
    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    for (const f of files) {
      formData.append("files", f);
    }
    formData.append("expiration", expiration);
    if (password.trim()) {
      formData.append("password", password.trim());
    }
    if (maxDownloads.trim()) {
      formData.append("maxDownloads", maxDownloads.trim());
    }

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        setProgress(pct);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = JSON.parse(xhr.responseText) as {
            files: UploadedFileResult[];
          };
          setProgress(100);
          saveUploadedResults(parsed.files);
          router.push("/result");
        } catch {
          setError(t.home.errorGeneric);
        }
      } else {
        try {
          const errJson = JSON.parse(xhr.responseText) as {
            error?: string;
            message?: string;
          };
          if (errJson.error === "FILE_TOO_LARGE") setError(t.home.errorFileTooLarge);
          else if (errJson.error === "TOO_MANY_FILES") setError(t.home.errorTooMany);
          else if (errJson.error === "BLOCKED_TYPE") setError(t.home.errorBlockedType);
          else setError(errJson.message || t.home.errorGeneric);
        } catch {
          setError(t.home.errorGeneric);
        }
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setError(t.home.errorGeneric);
    };

    xhr.send(formData);
  };

  const expirationOptions: Array<{ value: ExpirationOption; label: string }> = [
    { value: "1h", label: t.home.exp1h },
    { value: "24h", label: t.home.exp24h },
    { value: "7d", label: t.home.exp7d },
  ];

  return (
    <div className="space-y-6">
      {/* Dropzone Card */}
      <Card className="overflow-hidden border-zinc-200/90 shadow-md dark:border-zinc-800">
        <CardContent className="p-5 sm:p-8 space-y-6">
          <div
            role="button"
            tabIndex={0}
            onClick={() => !uploading && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !uploading) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!uploading) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              "group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all cursor-pointer",
              isDragging
                ? "border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30"
                : "border-zinc-300 bg-zinc-50/60 hover:border-indigo-400 hover:bg-indigo-50/30 dark:border-zinc-700 dark:bg-zinc-950/40 dark:hover:border-indigo-500/70 dark:hover:bg-indigo-950/20",
              uploading && "pointer-events-none opacity-60"
            )}
          >
            <input
              ref={inputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files) addFiles(e.target.files);
                e.target.value = "";
              }}
            />

            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 transition-transform group-hover:scale-105 dark:bg-indigo-950/80 dark:text-indigo-400">
              <CloudUpload className="h-7 w-7" />
            </div>

            <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100 sm:text-lg">
              {t.home.dropTitle}
            </p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {t.home.dropSubtitle}
            </p>
            <p className="mt-3 text-xs text-zinc-400 dark:text-zinc-500">
              {t.home.limitsHint}
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Selected Files List */}
          {files.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  {t.home.selectedFiles} ({files.length}/{MAX_FILES})
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={uploading || files.length >= MAX_FILES}
                    onClick={() => inputRef.current?.click()}
                  >
                    {t.home.addMore}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={uploading}
                    onClick={() => setFiles([])}
                    className="text-red-600 hover:text-red-700 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t.home.clearAll}
                  </Button>
                </div>
              </div>

              <ul className="divide-y divide-zinc-200/80 rounded-xl border border-zinc-200/80 bg-zinc-50/50 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950/40">
                {files.map((file, idx) => (
                  <li
                    key={`${file.name}-${file.size}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600 shadow-xs ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-indigo-400 dark:ring-zinc-800">
                        <FileIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {file.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>{formatBytes(file.size)}</span>
                          <span>•</span>
                          <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                            {getFileTypeLabel(file.type, file.name)}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={uploading}
                      onClick={() => removeFile(idx)}
                      className="h-8 w-8 shrink-0 text-zinc-400 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Share Link Settings */}
          <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/40 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-950/30 space-y-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              {t.home.settingsTitle}
            </h3>

            <div className="grid gap-4 sm:grid-cols-3">
              {/* Expiration */}
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5 text-xs">
                  <Clock className="h-3.5 w-3.5 text-zinc-500" />
                  {t.home.expirationLabel}
                </Label>
                <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-zinc-950">
                  {expirationOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={uploading}
                      onClick={() => setExpiration(opt.value)}
                      className={cn(
                        "rounded-md px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                        expiration === opt.value
                          ? "bg-indigo-600 text-white shadow-xs dark:bg-indigo-500"
                          : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="share-password" className="flex items-center gap-1.5 text-xs">
                  <Lock className="h-3.5 w-3.5 text-zinc-500" />
                  {t.home.passwordLabel}
                </Label>
                <div className="relative">
                  <Input
                    id="share-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    disabled={uploading}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.home.passwordPlaceholder}
                    className="pe-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 end-2.5 flex items-center text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 cursor-pointer"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Max Downloads */}
              <div className="space-y-2">
                <Label htmlFor="max-downloads" className="flex items-center gap-1.5 text-xs">
                  <Hash className="h-3.5 w-3.5 text-zinc-500" />
                  {t.home.maxDownloadsLabel}
                </Label>
                <Input
                  id="max-downloads"
                  type="number"
                  min={1}
                  max={10000}
                  value={maxDownloads}
                  disabled={uploading}
                  onChange={(e) => setMaxDownloads(e.target.value)}
                  placeholder={t.home.maxDownloadsPlaceholder}
                />
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <span>{t.home.progressLabel}</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} />
            </div>
          )}

          {/* Upload Action */}
          <Button
            type="button"
            size="lg"
            className="w-full"
            disabled={uploading || files.length === 0}
            onClick={handleUpload}
          >
            <Sparkles className="h-4 w-4" />
            {uploading ? t.home.uploading : t.home.uploadButton}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
