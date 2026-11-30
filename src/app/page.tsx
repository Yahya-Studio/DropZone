"use client";

import { Clock, Hash, Lock, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { UploadZone } from "@/components/upload-zone";
import { useApp } from "@/components/providers/app-provider";

export default function HomePage() {
  const { t } = useApp();
  const featureIcons = [Clock, Lock, Hash];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-10">
      {/* Hero */}
      <section className="text-center space-y-4">
        <Badge variant="default" className="px-3 py-1 text-xs">
          <Shield className="h-3.5 w-3.5" />
          {t.home.badge}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl dark:text-zinc-50">
          {t.home.title}
        </h1>
        <p className="mx-auto max-w-2xl text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
          {t.home.subtitle}
        </p>
      </section>

      {/* Upload Area */}
      <UploadZone />

      {/* Features */}
      <section className="grid gap-4 sm:grid-cols-3">
        {t.home.features.map((feat, idx) => {
          const Icon = featureIcons[idx] || Shield;
          return (
            <Card key={feat.title} className="border-zinc-200/70 dark:border-zinc-800/70">
              <CardContent className="p-5 space-y-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {feat.title}
                </h2>
                <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {feat.desc}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
