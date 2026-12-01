import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rules = await prisma.urlRedirect.findMany({
      where: { isActive: true },
      select: {
        sourceUrl: true,
        targetUrl: true,
        statusCode: true,
      },
    });
    return NextResponse.json(
      { rules },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    console.error("[/api/redirects] Error:", err);
    return NextResponse.json({ rules: [] }, { status: 200 });
  }
}
