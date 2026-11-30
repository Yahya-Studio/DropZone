import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Pool } from "pg";
import type { SharedFileRecord } from "../types";

export interface CreateFileInput {
  originalName: string;
  storagePath: string;
  fileSize: number;
  mimeType: string;
  shareCode: string;
  manageTokenHash: string;
  passwordHash: string | null;
  expiresAt: Date;
  maxDownloads: number | null;
}

interface DbRow {
  id: string;
  original_name: string;
  storage_path: string;
  file_size: number | string;
  mime_type: string;
  share_code: string;
  manage_token_hash: string;
  password_hash: string | null;
  expires_at: string | Date;
  max_downloads: number | null;
  download_count: number;
  created_at: string | Date;
}

function mapRow(row: DbRow): SharedFileRecord {
  return {
    id: row.id,
    originalName: row.original_name,
    storagePath: row.storage_path,
    fileSize: Number(row.file_size),
    mimeType: row.mime_type,
    shareCode: row.share_code,
    manageTokenHash: row.manage_token_hash,
    passwordHash: row.password_hash,
    expiresAt:
      row.expires_at instanceof Date
        ? row.expires_at.toISOString()
        : String(row.expires_at),
    maxDownloads: row.max_downloads,
    downloadCount: Number(row.download_count),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  };
}

export function resolveDbDriver(): "supabase" | "postgres" {
  const explicit = process.env.DB_DRIVER?.toLowerCase();
  if (explicit === "postgres" || explicit === "supabase") {
    return explicit;
  }
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return "supabase";
  }
  return "postgres";
}

let pgPool: Pool | null = null;
function getPgPool(): Pool {
  if (!pgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not configured. Set DATABASE_URL or configure Supabase credentials."
      );
    }
    pgPool = new Pool({ connectionString });
  }
  return pgPool;
}

let supabaseAdmin: SupabaseClient | null = null;
export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
      throw new Error(
        "Supabase credentials missing. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
      );
    }
    supabaseAdmin = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return supabaseAdmin;
}

export async function createFileRecord(
  input: CreateFileInput
): Promise<SharedFileRecord> {
  const driver = resolveDbDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shared_files")
      .insert({
        original_name: input.originalName,
        storage_path: input.storagePath,
        file_size: input.fileSize,
        mime_type: input.mimeType,
        share_code: input.shareCode,
        manage_token_hash: input.manageTokenHash,
        password_hash: input.passwordHash,
        expires_at: input.expiresAt.toISOString(),
        max_downloads: input.maxDownloads,
      })
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(`Supabase insert failed: ${error?.message || "unknown"}`);
    }
    return mapRow(data as DbRow);
  }

  const pool = getPgPool();
  const res = await pool.query<DbRow>(
    `INSERT INTO shared_files (
      original_name, storage_path, file_size, mime_type,
      share_code, manage_token_hash, password_hash, expires_at, max_downloads
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      input.originalName,
      input.storagePath,
      input.fileSize,
      input.mimeType,
      input.shareCode,
      input.manageTokenHash,
      input.passwordHash,
      input.expiresAt.toISOString(),
      input.maxDownloads,
    ]
  );
  return mapRow(res.rows[0]);
}

export async function getFileByShareCode(
  shareCode: string
): Promise<SharedFileRecord | null> {
  const driver = resolveDbDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shared_files")
      .select("*")
      .eq("share_code", shareCode)
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase query failed: ${error.message}`);
    }
    return data ? mapRow(data as DbRow) : null;
  }

  const pool = getPgPool();
  const res = await pool.query<DbRow>(
    `SELECT * FROM shared_files WHERE share_code = $1 LIMIT 1`,
    [shareCode]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

export async function getFilesByShareCodes(
  shareCodes: string[]
): Promise<SharedFileRecord[]> {
  if (shareCodes.length === 0) return [];
  const driver = resolveDbDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shared_files")
      .select("*")
      .in("share_code", shareCodes)
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(`Supabase batch query failed: ${error.message}`);
    }
    return (data || []).map((row) => mapRow(row as DbRow));
  }

  const pool = getPgPool();
  const res = await pool.query<DbRow>(
    `SELECT * FROM shared_files WHERE share_code = ANY($1::text[]) ORDER BY created_at DESC`,
    [shareCodes]
  );
  return res.rows.map(mapRow);
}

/**
 * Atomically verifies that the file is not expired and has remaining downloads,
 * then increments download_count by 1. Returns the updated record or null.
 */
export async function claimFileDownload(
  shareCode: string
): Promise<SharedFileRecord | null> {
  const driver = resolveDbDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.rpc("claim_file_download", {
      p_share_code: shareCode,
    });
    if (error) {
      throw new Error(`Supabase RPC claim_file_download failed: ${error.message}`);
    }
    const rows = Array.isArray(data) ? data : data ? [data] : [];
    return rows[0] ? mapRow(rows[0] as DbRow) : null;
  }

  const pool = getPgPool();
  const res = await pool.query<DbRow>(
    `UPDATE shared_files
     SET download_count = download_count + 1
     WHERE share_code = $1
       AND expires_at > NOW()
       AND (max_downloads IS NULL OR download_count < max_downloads)
     RETURNING *`,
    [shareCode]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}

export async function deleteFileByShareCode(
  shareCode: string
): Promise<SharedFileRecord | null> {
  const driver = resolveDbDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb
      .from("shared_files")
      .delete()
      .eq("share_code", shareCode)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(`Supabase delete failed: ${error.message}`);
    }
    return data ? mapRow(data as DbRow) : null;
  }

  const pool = getPgPool();
  const res = await pool.query<DbRow>(
    `DELETE FROM shared_files WHERE share_code = $1 RETURNING *`,
    [shareCode]
  );
  return res.rows[0] ? mapRow(res.rows[0]) : null;
}
