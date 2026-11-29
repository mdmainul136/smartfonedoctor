import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminAction } from "@/actions/auth";
import { upsertCmsPageAction } from "@/actions/cmsPages";
import type { CMSPage } from "@/lib/cmsData";

export const dynamic = "force-dynamic";

/**
 * Stable REST endpoint for saving/publishing CMS & Puck builder pages.
 * Immune to Next.js Server Action hash rotation across Docker/Dokploy deployments.
 */
export async function POST(req: NextRequest) {
  if (!(await getCurrentAdminAction())) {
    return NextResponse.json(
      { success: false, error: "Admin session expired. Please sign in again." },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as { page?: CMSPage };
    if (!body?.page || !body.page.slug) {
      return NextResponse.json(
        { success: false, error: "Invalid page payload." },
        { status: 400 }
      );
    }

    const res = await upsertCmsPageAction(body.page);
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to save CMS page.",
      },
      { status: 500 }
    );
  }
}
