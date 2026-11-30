"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  Clock,
  Download,
  File as FileIcon,
  Hash,
  Home,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers/app-provider";
import type { PublicFileInfo } from "@/lib/types";
import { formatBytes, formatRemainingTime, getFileTypeLabel } from "@/lib/utils";

function DownloadPageContent() {
  const params = useParams<{ shareCode: string }>();
  const shareCode = params?.shareCode || "";
  const { t, locale } = useApp();

  const [file, setFile] = useState<PublicFileInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const loadMetadata = async () => {
    try {
      const res = await fetch(`/api/files/${encodeURIComponent(shareCode)}`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setNotFound(true);
        setFile(null);
        return;
      }
      if (!res.ok) {
        setNotFound(true);
        return;
      }
      const data = (await res.json()) as { file: PublicFileInfo };
      setFile(data.file);
      setNotFound(false);
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!shareCode) return;
    const id = setTimeout(() => {
      void loadMetadata();
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shareCode]);

  const triggerDownload = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!file) return;

    setPasswordError(null);
    setDownloading(true);

    try {
      if (file.hasPassword) {
        const verifyRes = await fetch(
          `/api/files/${encodeURIComponent(shareCode)}/verify`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          }
        );
        if (!verifyRes.ok) {
          setPasswordError(t.download.wrongPassword);
          setDownloading(false);
          return;
        }
      }

      const dlRes = await fetch(
        `/api/files/${encodeURIComponent(shareCode)}/download`,
        file.hasPassword
          ? {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ password }),
            }
          : { method: "GET" }
      );

      if (!dlRes.ok) {
        await loadMetadata();
        setDownloading(false);
        return;
      }

      const blob = await dlRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      await loadMetadata();
    } catch {
      await loadMetadata();
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
          {t.download.loading}
        </p>
      </div>
    );
  }

  if (notFound || !file || file.isExpired || file.isLimitReached) {
    let title: string = t.download.notFoundTitle;
    let desc: string = t.download.notFoundDesc;
    if (file?.isExpired) {
      title = t.download.expiredTitle;
      desc = t.download.expiredDesc;
    } else if (file?.isLimitReached) {
      title = t.download.limitTitle;
      desc = t.download.limitDesc;
    }

    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <Card>
          <CardContent className="p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {title}
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{desc}</p>
            </div>
            <Button asChild>
              <Link href="/">
                <Home className="h-4 w-4" />
                {t.download.backHome}
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const remaining = formatRemainingTime(file.expiresAt, locale);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 sm:py-16">
      <Card className="overflow-hidden shadow-md">
        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* File Header */}
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
              <FileIcon className="h-8 w-8" />
            </div>
            <div className="w-full space-y-1">
              <h1 className="break-all text-lg font-bold text-zinc-900 sm:text-xl dark:text-zinc-50">
                {file.originalName}
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Badge variant="secondary">
                  {getFileTypeLabel(file.mimeType, file.originalName)}
                </Badge>
                {file.hasPassword && (
                  <Badge variant="warning">
                    <Lock className="h-3 w-3" />
                    {t.result.protected}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* File Metadata Grid */}
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 text-center dark:border-zinc-800 dark:bg-zinc-950/50">
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {t.download.fileSize}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {formatBytes(file.fileSize)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1">
                <Hash className="h-3 w-3" />
                {t.download.downloadsCount}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {file.downloadCount}
                {file.maxDownloads !== null ? ` / ${file.maxDownloads}` : ""}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1">
                <Clock className="h-3 w-3" />
                {t.download.timeLeft}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                {remaining.label}
              </p>
            </div>
          </div>

          {/* Password or Direct Download */}
          {file.hasPassword ? (
            <form onSubmit={triggerDownload} className="space-y-4">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-900/50 dark:bg-amber-950/30 space-y-1">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                  <Lock className="h-4 w-4" />
                  {t.download.passwordRequired}
                </p>
                <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                  {t.download.passwordPrompt}
                </p>
              </div>

              <div className="space-y-2">
                <Input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(null);
                  }}
                  placeholder={t.download.passwordPlaceholder}
                />
                {passwordError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {passwordError}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={downloading || !password}
              >
                {downloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t.download.downloading}
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    {t.download.verifyAndDownload}
                  </>
                )}
              </Button>
            </form>
          ) : (
            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={downloading}
              onClick={() => triggerDownload()}
            >
              {downloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t.download.downloading}
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  {t.download.downloadButton}
                </>
              )}
            </Button>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-zinc-400 dark:text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            {t.download.secureNote}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DownloadPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-24 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600 dark:text-indigo-400" />
        </div>
      }
    >
      <DownloadPageContent />
    </Suspense>
  );
}
