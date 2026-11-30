import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const BLOB_PREFIX = "media-blob:";

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

const SAFE_FILENAME_RE = /^[a-z0-9][a-z0-9._-]{0,140}\.(jpg|jpeg|png|webp|gif|avif)$/i;

function imageResponse(bytes: Uint8Array, mimeType: string) {
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

/**
 * Dynamic handler for /uploads/[filename].
 * Next.js production servers do not serve files written to /public at runtime,
 * and Docker container rebuilds wipe ephemeral /public/uploads files.
 * This route serves from local disk cache first, then falls back to PostgreSQL
 * (taxonomy_stores row "media-blob:<filename>") and re-warms disk cache.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename: rawFilename } = await context.params;
  const safeName = path.basename(rawFilename || "");
  if (!SAFE_FILENAME_RE.test(safeName)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ext = path.extname(safeName).toLowerCase();
  const fallbackMime = EXT_TO_MIME[ext] || "application/octet-stream";
  const diskPath = path.join(UPLOADS_DIR, safeName);

  // 1. Fast path: local disk cache
  try {
    const fileBytes = await fs.readFile(diskPath);
    if (fileBytes.byteLength > 0) {
      return imageResponse(fileBytes, fallbackMime);
    }
  } catch {
    // Not on local disk (e.g. after a fresh Docker deploy) — fall through to PostgreSQL
  }

  // 2. Persistent fallback: PostgreSQL blob store
  try {
    const row = await prisma.taxonomyStore.findUnique({
      where: { id: `${BLOB_PREFIX}${safeName}` },
    });
    const payload = row?.data as { mimeType?: string; base64?: string } | null;
    if (payload && typeof payload.base64 === "string" && payload.base64.length > 0) {
      const buf = Buffer.from(payload.base64, "base64");
      const mimeType =
        typeof payload.mimeType === "string" && payload.mimeType.startsWith("image/")
          ? payload.mimeType
          : fallbackMime;

      // Best-effort local disk cache warm-up for subsequent requests
      try {
        await fs.mkdir(UPLOADS_DIR, { recursive: true });
        await fs.writeFile(diskPath, buf);
      } catch {
        /* read-only or ephemeral FS is fine — DB copy remains authoritative */
      }

      return imageResponse(buf, mimeType);
    }
  } catch (err) {
    console.error("[uploads] Failed reading media blob from PostgreSQL:", err);
  }

  return new NextResponse("Not found", { status: 404 });
}
