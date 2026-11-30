<div align="center">

[العربية](README.md) | **English**

# DropZone

**Fast, Lightweight & Secure Temporary File Sharing**

Share files in seconds with auto-expiring links, optional password protection, and atomic download limits — no account required.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-Components-09090B?style=for-the-badge&logo=shadcnui&logoColor=white)](https://ui.shadcn.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Database_%26_Storage-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Compatible-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started from Scratch](#getting-started-from-scratch)
  - [1. Clone & Install](#1-clone--install)
  - [2. Configure Environment Variables](#2-configure-environment-variables)
  - [Option A: Production Setup with Supabase](#option-a-production-setup-with-supabase)
  - [Option B: Local Testing with PostgreSQL](#option-b-local-testing-with-postgresql)
  - [3. Run the Application](#3-run-the-application)
- [How to Use DropZone](#how-to-use-dropzone)
- [API Reference](#api-reference)
- [Security Architecture](#security-architecture)
- [Environment Variables Reference](#environment-variables-reference)
- [License](#license)

---

## Overview

**DropZone** is a modern, full-stack temporary file sharing tool built entirely inside a single **Next.js (App Router)** project. Instead of bloated cloud storage platforms or complex user-account systems, DropZone lets anyone drag and drop files, configure expiration and access rules, and immediately get a secure shareable link plus a secret management token.

It is engineered with a **dual-driver architecture** so you can:
- Deploy to production using **Supabase** (PostgreSQL + Private Storage Bucket).
- Develop and test locally using **standard PostgreSQL (`pg`)** + local private disk storage without needing an internet connection or cloud account.

---

## Key Features

### File Uploading
- **Drag & Drop Zone**: Upload single or multiple files at once (up to 10 files per batch, 50 MB per file by default).
- **Live Upload Progress**: Real-time upload percentage bar powered by `XMLHttpRequest` progress events.
- **File Preview & Validation**: Displays file name, formatted size, and type badge before upload; validates size, count, and blocks dangerous executable extensions on both client and server.

### Share Link Controls
- **Auto-Expiring Links**: Choose between `1 Hour`, `24 Hours`, or `7 Days`.
- **Optional Password Protection**: Protect sensitive files with a password hashed server-side using `scrypt`.
- **Download Caps**: Limit the exact number of downloads allowed per link (e.g. `1`, `5`, `10`, or unlimited).
- **One-Click Copy & Native Share**: Copy the link or share via the Web Share API.

### Download & Management
- **Dedicated Download Page (`/f/[shareCode]`)**: Shows file metadata, remaining time, and download count; handles password prompts and clear error states for expired, exhausted, or deleted links.
- **Session File Manager (`/manage`)**: Automatically tracks files uploaded in the current browser session, refreshes live download counts from the database, and lets you revoke/delete files anytime using the secret `manageToken` — no login required.

### Modern UI & Accessibility
- **Bilingual (AR / EN)**: Full **Arabic (RTL)** and **English (LTR)** support with instant switching.
- **Dark & Light Mode**: Respects OS preferences by default with a persistent manual toggle and zero-flash rendering.
- **Responsive Design**: Clean SaaS layout optimized for mobile, tablet, and desktop.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router + Route Handlers) |
| **Language** | TypeScript 5 |
| **Styling & UI** | Tailwind CSS 4, shadcn/ui (Radix Primitives), Lucide Icons |
| **Database** | Supabase PostgreSQL / Local PostgreSQL (`pg`) |
| **File Storage** | Supabase Storage (Private Bucket) / Local Private Disk Storage |
| **Security** | Node `crypto` (`scrypt`, `timingSafeEqual`, `randomBytes`), In-Memory Rate Limiter |

---

## Project Structure

```text
DropZone/
├── supabase/
│   └── schema.sql                  # Complete PostgreSQL / Supabase schema, indexes, RPC & RLS
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload/route.ts                     # POST: Validate, store & create share links
│   │   │   └── files/
│   │   │       ├── batch/route.ts                  # POST: Refresh live status for managed files
│   │   │       └── [shareCode]/
│   │   │           ├── route.ts                    # GET: Public metadata | DELETE: Revoke & delete
│   │   │           ├── verify/route.ts             # POST: Verify link password
│   │   │           └── download/route.ts           # GET/POST: Atomic claim & stream file
│   │   ├── f/[shareCode]/page.tsx  # Shared file download page
│   │   ├── manage/page.tsx         # Session file manager & token-based deletion
│   │   ├── result/page.tsx         # Upload results, share links & manage tokens
│   │   ├── globals.css             # Tailwind v4 + color-scheme tokens
│   │   ├── layout.tsx              # Root layout, FOUC-free theme & RTL/LTR setup
│   │   └── page.tsx                # Home page with hero & upload zone
│   ├── components/
│   │   ├── providers/app-provider.tsx
│   │   ├── ui/                     # shadcn/ui components (Button, Card, Input, Badge, Progress...)
│   │   ├── navbar.tsx              # Top navigation, language & theme toggles
│   │   └── upload-zone.tsx         # Drag & drop uploader + share settings
│   └── lib/
│       ├── db/index.ts             # Dual DB adapter (Supabase & pg)
│       ├── storage/index.ts        # Dual Storage adapter (Supabase Private Bucket & Local)
│       ├── i18n.ts                 # Arabic & English dictionaries
│       ├── rate-limit.ts           # Sliding-window rate limiter
│       ├── security.ts             # Token generation, scrypt hashing, file validation
│       ├── session-store.ts        # Browser sessionStorage/localStorage helpers
│       ├── types.ts                # Shared TypeScript interfaces
│       └── utils.ts                # Formatting & Tailwind class helpers
├── .env.example                    # Environment variables template (no secrets)
├── .gitignore                      # Protects .env*, node_modules, and .dropzone-storage/
├── LICENSE                         # MIT License
├── README.md                       # Arabic documentation
└── README.en.md                    # English documentation
```

---

## Prerequisites

- **Node.js** `v20+` and **npm**
- Either:
  - A **Supabase** account & project (for production/cloud), **OR**
  - A **PostgreSQL** server installed locally (for local testing)

---

## Getting Started from Scratch

### 1. Clone & Install

```bash
git clone https://github.com/your-username/DropZone.git
cd DropZone
npm install
```

### 2. Configure Environment Variables

Copy the example file to `.env.local`:

```bash
cp .env.example .env.local
```

> **Note:** `.env.local` and `.env*` are ignored by `.gitignore` so your keys and database credentials are never committed to GitHub.

---

### Option A: Production Setup with Supabase

1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Create the Database Table, Function & RLS Policies**:
   - Open your Supabase Dashboard → **SQL Editor** → **New Query**.
   - Copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - This creates the `shared_files` table, indexes, the atomic `claim_file_download` RPC function, and enables **Row Level Security (RLS)** so anonymous clients cannot bypass your Next.js API.
3. **Create a Private Storage Bucket**:
   - Go to **Storage** → **New bucket**.
   - Enter the bucket name: `dropzone-files`
   - Keep **Public bucket** **UNCHECKED** (Private) so files cannot be accessed via public URLs.
4. **Get Your API Keys**:
   - Go to **Project Settings** → **API**.
   - Copy the **Project URL** (`NEXT_PUBLIC_SUPABASE_URL`) and the **`service_role` secret key** (`SUPABASE_SERVICE_ROLE_KEY`).
   - > **Security Warning:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in client components or prefix it with `NEXT_PUBLIC_`. DropZone only uses it inside server-side Route Handlers.
5. **Update `.env.local`**:
   ```env
   DB_DRIVER=supabase
   STORAGE_DRIVER=supabase

   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   SUPABASE_STORAGE_BUCKET=dropzone-files

   MAX_FILE_SIZE_MB=50
   MAX_FILES_PER_UPLOAD=10
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

---

### Option B: Local Testing with PostgreSQL

1. **Create a local database and apply the schema**:
   ```bash
   createdb dropzone
   psql -d dropzone -f supabase/schema.sql
   ```
2. **Update `.env.local`**:
   ```env
   DB_DRIVER=postgres
   STORAGE_DRIVER=local

   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/dropzone
   LOCAL_STORAGE_DIR=./.dropzone-storage

   MAX_FILE_SIZE_MB=50
   MAX_FILES_PER_UPLOAD=10
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

---

### 3. Run the Application

**Development mode:**
```bash
npm run dev
```

**Production build & start:**
```bash
npm run build
npm start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## How to Use DropZone

1. **Upload (`/`)**: Drag and drop files, select expiration (`1 Hour`, `24 Hours`, `7 Days`), optionally set a password and download limit, then upload.
2. **Share (`/result`)**: Copy the share link (`/f/<shareCode>`) and save the secret manage token if needed across devices.
3. **Download (`/f/[shareCode]`)**: View file details, enter password if protected, and download safely.
4. **Manage (`/manage`)**: Track session uploads, check live download counts and remaining time, or permanently delete files.

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/upload` | Upload `multipart/form-data` (`files`, `expiration`, `password`, `maxDownloads`). Returns share URLs and manage tokens. |
| `GET` | `/api/files/[shareCode]` | Returns safe public metadata (`PublicFileInfo`) without exposing password hashes or storage paths. |
| `DELETE` | `/api/files/[shareCode]` | Deletes file from storage and database. Requires `x-manage-token` header (or `manageToken` in JSON body). |
| `POST` | `/api/files/[shareCode]/verify` | Verifies password for a protected file (`{ password }`). Rate-limited against brute force. |
| `GET` / `POST` | `/api/files/[shareCode]/download` | Validates expiration, download limit, and password, atomically increments `download_count`, and streams the file. |
| `POST` | `/api/files/batch` | Accepts `{ items: [{ shareCode, manageToken }] }` and returns verified live metadata for `/manage`. |

---

## Security Architecture

- **Private Storage Only**: Neither Supabase Storage nor local storage serves files directly. All downloads pass through `/api/files/[shareCode]/download`.
- **Server-Side File Validation**: Rejects empty files, oversized files, batches exceeding `MAX_FILES_PER_UPLOAD`, and dangerous executable extensions.
- **Cryptographic Random Tokens**: `shareCode` and `manageToken` are generated with `crypto.randomBytes`.
- **Hashed Secrets**: Passwords and manage tokens are hashed with `crypto.scryptSync` + unique 16-byte salts and verified using `crypto.timingSafeEqual`.
- **Atomic Download Counting**: `claim_file_download` atomically verifies expiration and increments `download_count` in PostgreSQL.
- **Rate Limiting**: Protects upload, verification, download, and delete endpoints (`429 Too Many Requests`).
- **Path Traversal Protection**: Local storage verifies that every file path stays strictly inside `LOCAL_STORAGE_DIR`.

---

## Environment Variables Reference

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `DB_DRIVER` | No | Auto-detected | `"supabase"` or `"postgres"` |
| `STORAGE_DRIVER` | No | Auto-detected | `"supabase"` or `"local"` |
| `NEXT_PUBLIC_SUPABASE_URL` | If Supabase | — | Your Supabase Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | If Supabase | — | Supabase Service Role secret key (server-only) |
| `SUPABASE_STORAGE_BUCKET` | No | `dropzone-files` | Private Supabase Storage bucket name |
| `DATABASE_URL` | If Postgres | — | PostgreSQL connection string |
| `LOCAL_STORAGE_DIR` | No | `./.dropzone-storage` | Local directory for private file storage |
| `MAX_FILE_SIZE_MB` | No | `50` | Max size per uploaded file in MB |
| `MAX_FILES_PER_UPLOAD` | No | `10` | Max number of files per upload batch |
| `NEXT_PUBLIC_APP_URL` | No | Request origin | Base URL used when generating share links |

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.
