"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  File as FileIcon,
  Hash,
  KeyRound,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/components/providers/app-provider";
import { getSessionFiles, removeSessionFile } from "@/lib/session-store";
import type { PublicFileInfo, SessionFileEntry } from "@/lib/types";
import { formatBytes, formatRemainingTime } from "@/lib/utils";

interface ManagedItem {
  session: SessionFileEntry;
  live?: PublicFileInfo;
}

export default function ManagePage() {
  const { t, locale } = useApp();
  const [items, setItems] = useState<ManagedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [manualCode, setManualCode] = useState("");
  const [manualToken, setManualToken] = useState("");
  const [manualDeleting, setManualDeleting] = useState(false);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    const sessionEntries = getSessionFiles();
    if (sessionEntries.length === 0) {
      setItems([]);
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/files/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: sessionEntries.map((s) => ({
            shareCode: s.shareCode,
            manageToken: s.manageToken,
          })),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { files: PublicFileInfo[] };
        const liveMap = new Map(data.files.map((f) => [f.shareCode, f]));
        // Keep only entries that still exist in DB
        const active: ManagedItem[] = [];
        for (const entry of sessionEntries) {
          const live = liveMap.get(entry.shareCode);
          if (live) {
            active.push({ session: entry, live });
          } else {
            removeSessionFile(entry.shareCode);
          }
        }
        setItems(active);
      } else {
        setItems(sessionEntries.map((session) => ({ session })));
      }
    } catch {
      setItems(sessionEntries.map((session) => ({ session })));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      void loadFiles();
    }, 0);
    return () => clearTimeout(id);
  }, [loadFiles]);

  const copyShareUrl = async (shareCode: string) => {
    const url = `${window.location.origin}/f/${shareCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(shareCode);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (shareCode: string, manageToken: string) => {
    if (!window.confirm(t.manage.deleteConfirm)) return;
    setFeedback(null);
    setDeletingCode(shareCode);

    try {
      const res = await fetch(`/api/files/${encodeURIComponent(shareCode)}`, {
        method: "DELETE",
        headers: {
          "x-manage-token": manageToken,
        },
      });

      if (res.ok || res.status === 404) {
        removeSessionFile(shareCode);
        setItems((prev) => prev.filter((i) => i.session.shareCode !== shareCode));
        setFeedback({ type: "success", text: t.manage.deleteSuccess });
      } else {
        setFeedback({ type: "error", text: t.manage.deleteError });
      }
    } catch {
      setFeedback({ type: "error", text: t.manage.deleteError });
    } finally {
      setDeletingCode(null);
    }
  };

  const handleManualDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim() || !manualToken.trim()) return;
    setFeedback(null);
    setManualDeleting(true);

    try {
      const res = await fetch(
        `/api/files/${encodeURIComponent(manualCode.trim())}`,
        {
          method: "DELETE",
          headers: {
            "x-manage-token": manualToken.trim(),
          },
        }
      );

      if (res.ok) {
        removeSessionFile(manualCode.trim());
        setItems((prev) =>
          prev.filter((i) => i.session.shareCode !== manualCode.trim())
        );
        setManualCode("");
        setManualToken("");
        setFeedback({ type: "success", text: t.manage.deleteSuccess });
      } else {
        setFeedback({ type: "error", text: t.manage.deleteError });
      }
    } catch {
      setFeedback({ type: "error", text: t.manage.deleteError });
    } finally {
      setManualDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-50">
            {t.manage.title}
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t.manage.subtitle}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadFiles}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          {t.manage.refresh}
        </Button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Session Files List */}
      {items.length === 0 && !loading ? (
        <Card>
          <CardContent className="p-10 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
              <FileIcon className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                {t.manage.emptyTitle}
              </h2>
              <p className="mx-auto max-w-md text-sm text-zinc-500 dark:text-zinc-400">
                {t.manage.emptyDesc}
              </p>
            </div>
            <Button asChild>
              <Link href="/">
                <Upload className="h-4 w-4" />
                {t.manage.uploadNow}
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map(({ session, live }) => {
            const expiresAt = live?.expiresAt || session.expiresAt;
            const downloadCount = live?.downloadCount ?? 0;
            const maxDownloads = live?.maxDownloads ?? session.maxDownloads;
            const rem = formatRemainingTime(expiresAt, locale);
            const isExpired = live?.isExpired ?? rem.expired;
            const isLimitReached =
              live?.isLimitReached ??
              (maxDownloads !== null && downloadCount >= maxDownloads);

            return (
              <Card key={session.shareCode}>
                <CardContent className="p-4 sm:p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                      <FileIcon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {session.originalName}
                        </p>
                        {isExpired ? (
                          <Badge variant="destructive">
                            {t.manage.statusExpired}
                          </Badge>
                        ) : isLimitReached ? (
                          <Badge variant="warning">{t.manage.statusLimit}</Badge>
                        ) : (
                          <Badge variant="success">{t.manage.statusActive}</Badge>
                        )}
                        {session.hasPassword && (
                          <Badge variant="secondary">
                            <Lock className="h-3 w-3" />
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
                        <span>{formatBytes(session.fileSize)}</span>
                        <span className="flex items-center gap-1">
                          <Hash className="h-3 w-3" />
                          {t.manage.downloads}: {downloadCount}
                          {maxDownloads !== null ? ` / ${maxDownloads}` : ""}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {t.manage.remaining}: {rem.label}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => copyShareUrl(session.shareCode)}
                    >
                      {copiedCode === session.shareCode ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          {t.manage.copied}
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {t.manage.copyLink}
                        </>
                      )}
                    </Button>
                    <Button type="button" variant="outline" size="sm" asChild>
                      <Link href={`/f/${session.shareCode}`}>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      disabled={deletingCode === session.shareCode}
                      onClick={() =>
                        handleDelete(session.shareCode, session.manageToken)
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingCode === session.shareCode
                        ? t.manage.deleting
                        : t.manage.delete}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Manual Delete by Manage Token */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            {t.manage.manualTitle}
          </CardTitle>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t.manage.manualDesc}
          </p>
        </CardHeader>
        <CardContent>
          <form
            onSubmit={handleManualDelete}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Input
              dir="ltr"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder={t.manage.shareCodePlaceholder}
              required
            />
            <Input
              dir="ltr"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder={t.manage.manageTokenPlaceholder}
              required
            />
            <Button
              type="submit"
              variant="destructive"
              disabled={manualDeleting}
              className="shrink-0"
            >
              <Trash2 className="h-4 w-4" />
              {t.manage.deleteByToken}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
