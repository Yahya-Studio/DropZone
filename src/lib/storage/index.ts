import fs from "node:fs/promises";
import path from "node:path";
import { getSupabaseAdmin, resolveDbDriver } from "../db";

export function resolveStorageDriver(): "supabase" | "local" {
  const explicit = process.env.STORAGE_DRIVER?.toLowerCase();
  if (explicit === "local" || explicit === "supabase") {
    return explicit;
  }
  return resolveDbDriver() === "supabase" ? "supabase" : "local";
}

function getBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET || "dropzone-files";
}

function getLocalStorageDir(): string {
  return path.resolve(
    /*turbopackIgnore: true*/
    process.cwd(),
    process.env.LOCAL_STORAGE_DIR || "./.dropzone-storage"
  );
}

function resolveSafeLocalPath(storagePath: string): string {
  const baseDir = getLocalStorageDir();
  const target = path.resolve(/*turbopackIgnore: true*/ baseDir, storagePath);
  if (target !== baseDir && !target.startsWith(baseDir + path.sep)) {
    throw new Error("Invalid storage path");
  }
  return target;
}

export async function uploadObject(
  storagePath: string,
  buffer: Buffer,
  mimeType: string
): Promise<void> {
  const driver = resolveStorageDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { error } = await sb.storage
      .from(getBucketName())
      .upload(storagePath, buffer, {
        contentType: mimeType || "application/octet-stream",
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase storage upload failed: ${error.message}`);
    }
    return;
  }

  const target = resolveSafeLocalPath(storagePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
}

export async function downloadObject(storagePath: string): Promise<Buffer> {
  const driver = resolveStorageDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { data, error } = await sb.storage
      .from(getBucketName())
      .download(storagePath);

    if (error || !data) {
      throw new Error(
        `Supabase storage download failed: ${error?.message || "not found"}`
      );
    }
    const arrayBuffer = await data.arrayBuffer();
    return Buffer.from(arrayBuffer);
  }

  const target = resolveSafeLocalPath(storagePath);
  return fs.readFile(target);
}

export async function deleteObject(storagePath: string): Promise<void> {
  const driver = resolveStorageDriver();

  if (driver === "supabase") {
    const sb = getSupabaseAdmin();
    const { error } = await sb.storage
      .from(getBucketName())
      .remove([storagePath]);

    if (error) {
      throw new Error(`Supabase storage delete failed: ${error.message}`);
    }
    return;
  }

  const target = resolveSafeLocalPath(storagePath);
  try {
    await fs.unlink(target);
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException)?.code !== "ENOENT") {
      throw err;
    }
  }
}
