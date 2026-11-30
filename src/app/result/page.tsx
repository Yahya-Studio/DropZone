"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  File as FileIcon,
  FolderKanban,
  Hash,
  KeyRound,
  Lock,
  Share2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers/app-provider";
import { getLastUploadedResults } from "@/lib/session-store";
import type { UploadedFileResult } from "@/lib/types";
import { formatBytes, formatRemainingTime, getFileTypeLabel } from "@/lib/utils";

export default function ResultPage() {
  const { t, locale } = useApp();
  const [results, setResults] = useState<UploadedFileResult[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedTokenId, setCopiedTokenId] = useState<string | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      setResults(getLastUploadedResults());
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const copyText = async (text: string, id: string, isToken = false) => {
    try {
      await navigator.clipboard.writeText(text);
      if (isToken) {
        setCopiedTokenId(id);
        setTimeout(() => setCopiedTokenId(null), 2000);
      } else {
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  const shareLink = async (item: UploadedFileResult) => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: item.originalName,
          url: item.shareUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    await copyText(item.shareUrl, item.id);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
      <div className="text-center space-y-3">
        <Badge variant="success" className="px-3 py-1 text-xs">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {t.result.badge}
        </Badge>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
          {t.result.title}
        </h1>
        <p className="mx-auto max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
          {t.result.subtitle}
        </p>
      </div>

      {results.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-4">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              {t.result.noRecent}
            </p>
            <Button asChild>
              <Link href="/">
                <Upload className="h-4 w-4" />
                {t.result.uploadAnother}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {results.map((item) => {
            const rem = formatRemainingTime(item.expiresAt, locale);
            return (
              <Card key={item.id} className="overflow-hidden">
                <CardContent className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <FileIcon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.originalName}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                          <span>{formatBytes(item.fileSize)}</span>
                          <span>•</span>
                          <Badge variant="secondary">
                            {getFileTypeLabel(item.mimeType, item.originalName)}
                          </Badge>
                          <Badge variant="default">
                            <Clock className="h-3 w-3" />
                            {rem.label}
                          </Badge>
                          <Badge variant="secondary">
                            <Hash className="h-3 w-3" />
                            {item.maxDownloads ?? t.result.unlimited}
                          </Badge>
                          {item.hasPassword && (
                            <Badge variant="warning">
                              <Lock className="h-3 w-3" />
                              {t.result.protected}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Share URL Row */}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      readOnly
                      value={item.shareUrl}
                      dir="ltr"
                      className="font-mono text-xs bg-zinc-50 dark:bg-zinc-950"
                    />
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        onClick={() => copyText(item.shareUrl, item.id)}
                        className="flex-1 sm:flex-none"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="h-4 w-4" />
                            {t.result.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            {t.result.copyLink}
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => shareLink(item)}
                      >
                        <Share2 className="h-4 w-4" />
                        <span className="hidden sm:inline">{t.result.share}</span>
                      </Button>
                      <Button type="button" variant="outline" asChild>
                        <Link href={`/f/${item.shareCode}`}>
                          <ExternalLink className="h-4 w-4" />
                          <span className="sr-only">{t.result.openPage}</span>
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {/* Secret Manage Token */}
                  <div className="flex flex-col gap-2 rounded-lg border border-zinc-200/80 bg-zinc-50/70 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-950/50">
                    <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                      <KeyRound className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                      <span className="font-medium">{t.result.manageTokenLabel}:</span>
                      <code
                        dir="ltr"
                        className="rounded bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[11px] text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                      >
                        {item.manageToken}
                      </code>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyText(item.manageToken, item.id, true)}
                      className="h-7 text-xs"
                    >
                      {copiedTokenId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {t.result.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {t.result.copyToken}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button variant="outline" asChild>
          <Link href="/">
            <Upload className="h-4 w-4" />
            {t.result.uploadAnother}
          </Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/manage">
            <FolderKanban className="h-4 w-4" />
            {t.result.goToManage}
          </Link>
        </Button>
      </div>
    </div>
  );
}
