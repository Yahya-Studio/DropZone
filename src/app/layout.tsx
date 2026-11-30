import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { AppProvider } from "@/components/providers/app-provider";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "DropZone — Temporary Secure File Sharing",
  description:
    "Upload and share files via temporary, password-protected links with automatic expiration and download limits.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem("color-scheme");var m=document.querySelector('meta[name="color-scheme"]');if(m){m.content=s||"light dark";}var d=s?s==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);var l=localStorage.getItem("dropzone_locale");if(l==="en"||l==="ar"){document.documentElement.dir=l==="ar"?"rtl":"ltr";document.documentElement.lang=l;}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen antialiased flex flex-col">
        <AppProvider>
          <Suspense fallback={<div className="h-16 border-b border-zinc-200/80 dark:border-zinc-800/80" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-zinc-200/70 py-6 text-center text-xs text-zinc-500 dark:border-zinc-800/70 dark:text-zinc-400">
            DropZone &copy; 2026 — Temporary Secure File Sharing
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
