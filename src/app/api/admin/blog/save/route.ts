import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminAction } from "@/actions/auth";
import { upsertBlogPostAction } from "@/actions/blog";
import type { BlogArticle } from "@/lib/blogData";

export const dynamic = "force-dynamic";

/**
 * Stable REST endpoint for saving/publishing blog articles.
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
    const body = (await req.json()) as { article?: BlogArticle };
    if (!body?.article || !body.article.slug) {
      return NextResponse.json(
        { success: false, error: "Invalid article payload." },
        { status: 400 }
      );
    }

    const res = await upsertBlogPostAction(body.article);
    return NextResponse.json(res, { status: res.success ? 200 : 400 });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "Failed to save blog post.",
      },
      { status: 500 }
    );
  }
}
