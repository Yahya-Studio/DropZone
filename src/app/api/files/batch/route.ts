import { NextResponse } from "next/server";
import { getFilesByShareCodes } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp, toPublicFileInfo, verifySecret } from "@/lib/security";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`batch:${ip}`, 30, 5 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "RATE_LIMITED", message: "Too many requests." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      items?: Array<{ shareCode: string; manageToken: string }>;
    };

    const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    if (items.length === 0) {
      return NextResponse.json({ files: [] });
    }

    const tokenMap = new Map<string, string>();
    for (const item of items) {
      if (
        typeof item?.shareCode === "string" &&
        typeof item?.manageToken === "string"
      ) {
        tokenMap.set(item.shareCode, item.manageToken);
      }
    }

    const records = await getFilesByShareCodes(Array.from(tokenMap.keys()));
    const verified = records
      .filter((rec) => {
        const token = tokenMap.get(rec.shareCode);
        return Boolean(token && verifySecret(token, rec.manageTokenHash));
      })
      .map(toPublicFileInfo);

    return NextResponse.json({ files: verified });
  } catch (err) {
    console.error("Batch files error:", err);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to fetch managed files." },
      { status: 500 }
    );
  }
}
