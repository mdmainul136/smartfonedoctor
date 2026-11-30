import { permanentRedirect, redirect } from "next/navigation";
import prisma from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function MacRepairAliasPage() {
  // Honor any active Admin > SEO > Redirects rule for /repairs/mac first.
  try {
    const rule = await prisma.urlRedirect.findFirst({
      where: { sourceUrl: "/repairs/mac", isActive: true },
      select: { targetUrl: true, statusCode: true },
    });
    if (rule?.targetUrl && rule.targetUrl !== "/repairs/mac") {
      if (rule.statusCode === 302 || rule.statusCode === 307) {
        redirect(rule.targetUrl);
      }
      permanentRedirect(rule.targetUrl);
    }
  } catch {
    // Fall through to canonical computer/MacBook repair hub
  }

  permanentRedirect("/repairs/computer");
}
