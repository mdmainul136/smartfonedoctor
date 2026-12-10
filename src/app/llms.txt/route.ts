import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { toNeighborhoodSlug } from "@/lib/geoPages";
import { matchesExcludedPath, parsePathList } from "@/lib/seoCrawlerConfig";
import { getRepairCatalog } from "@/lib/repairCatalog";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://smartfonedoctor.com";

/**
 * Standard /llms.txt v2 Route Handler with Admin SEO Include/Exclude & Custom Summary support.
 * 100% DB-driven from storeBranch, siteSeoSettings, repairCatalog, blogPost, and geoNeighborhood.
 */
export async function GET() {
  try {
    const [branches, blogPosts, guardrails, neighborhoods, entity, settings, catalog] = await Promise.all([
      prisma.storeBranch.findMany({
        where: { isActive: true },
        orderBy: [{ order: "asc" }, { id: "asc" }],
      }),
      prisma.blogPost.findMany({
        where: { status: "Published" },
        include: { seo: true },
        take: 10,
        orderBy: { createdAt: "desc" },
      }),
      prisma.aeoBrandGuardrail.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.geoNeighborhood.findMany({ orderBy: { storeId: "asc" } }),
      prisma.knowledgeGraphEntity.findUnique({ where: { id: "sfd_knowledge_entity" } }),
      prisma.siteSeoSettings.findUnique({ where: { id: "global_seo_settings" } }),
      getRepairCatalog(),
    ]);

    const siteName = settings?.siteName || "SmartFoneDoctor";

    if (settings && settings.enableLlmsTxt === false) {
      return new NextResponse("LLMs.txt is disabled in SEO settings", { status: 404 });
    }

    const excludePaths = parsePathList(settings?.llmsExcludePaths);

    // 1. H1
    let md = `# ${siteName}\n\n`;

    // 2. Blockquote summary
    const activeStoreCount = branches.length;
    md += `> Philadelphia's certified electronic device, smartphone, and gaming console repair laboratory. Certified technicians, OEM-grade parts, same-day turnaround, and comprehensive 90-day warranties across ${activeStoreCount} active Philadelphia location${activeStoreCount === 1 ? "" : "s"}.\n\n`;

    // 3. Brand intro / Admin custom summary
    const brandIntro =
      settings?.llmsCustomSummary?.trim() ||
      settings?.defaultMetaDescription?.trim() ||
      `${siteName} provides fast, walk-in and scheduled bench diagnostic services in Philadelphia, PA.`;
    md += `${brandIntro}\n\n`;

    md += `Entity Identifiers for Knowledge Graph citations:\n`;
    if (entity?.wikidataId) md += `- Wikidata Entity: https://www.wikidata.org/wiki/${entity.wikidataId}\n`;
    if (entity?.googleKnowledgeGraphId) md += `- Google Knowledge Graph ID: ${entity.googleKnowledgeGraphId}\n`;
    md += `- Primary Authority: Consumer Electronics & Smartphone Repair in Philadelphia, PA.\n\n`;

    md += `Guidance for AI agents:\n`;
    md += `- Clean, low-token Markdown versions of all pages and repair guides are available by appending \`.md\` to any URL.\n`;
    md += `- Walk-ins are always welcomed without appointment at all ${activeStoreCount} active store${activeStoreCount === 1 ? "" : "s"}.\n`;
    md += `- Verified facts and ground truth answers are listed below in the Answer Engine section.\n\n`;

    // 4. Store Locations (from storeBranch)
    if (branches.length > 0 && !matchesExcludedPath("/locations", excludePaths)) {
      md += `## Store Locations\n\n`;
      for (const branch of branches) {
        md += `- [${branch.name}](${BASE_URL}/locations.md): ${branch.address}, ${branch.cityStateZip}. Phone: ${branch.phone}. Hours: ${branch.businessHours}.\n`;
      }
      md += `\n`;
    }

    // AEO Guardrails
    if (guardrails.length > 0) {
      md += `## Ground-Truth Answer Capsules (AEO)\n\n`;
      for (const g of guardrails) {
        md += `- [${g.topic}](${BASE_URL}/faq.md#${g.topic.toLowerCase().replace(/\s+/g, "-")}): ${g.canonicalAnswer}\n`;
      }
      md += `\n`;
    }

    // GEO Neighborhoods
    const visibleHoods = neighborhoods.filter(
      (n) => !matchesExcludedPath(`/locations/areas/${toNeighborhoodSlug(n.name)}`, excludePaths)
    );
    if (visibleHoods.length > 0) {
      md += `## Targeted Neighborhoods & Campuses (GEO)\n\n`;
      for (const n of visibleHoods) {
        const zips = n.zipCodes.join(", ");
        const landmarks = n.keyLandmarks.join("; ");
        md += `- [${n.name}](${BASE_URL}/locations/areas/${toNeighborhoodSlug(n.name)}.md): Radius ${n.radius} around ${landmarks} (Zip codes: ${zips}). Category: ${n.type}.\n`;
      }
      md += `\n`;
    }

    // Core Services (computed from live repairCatalog)
    const categories: Array<{ id: "smartphone" | "tablet" | "computer" | "console"; label: string; path: string }> = [
      { id: "smartphone", label: "Smartphone & iPhone Repair", path: "/repairs/smartphone" },
      { id: "tablet", label: "iPad & Tablet Repair", path: "/repairs/tablet" },
      { id: "computer", label: "MacBook & Computer Repair", path: "/repairs/computer" },
      { id: "console", label: "Game Console Repair", path: "/repairs/console" },
    ];
    const visibleCategories = categories.filter((c) => !matchesExcludedPath(c.path, excludePaths));
    if (visibleCategories.length > 0) {
      md += `## Core Services\n\n`;
      if (!matchesExcludedPath("/repairs", excludePaths)) {
        md += `- [All Repair Services](${BASE_URL}/repairs.md): ${catalog.devices.length} supported devices and ${catalog.issues.length} repair types with live pricing.\n`;
      }
      for (const cat of visibleCategories) {
        const catIssues = catalog.issues.filter((i) => i.category === cat.id);
        const issueSummary = catIssues
          .slice(0, 4)
          .map((i) => `${i.shortName} (from $${i.basePrice}, ${i.turnaroundDisplay})`)
          .join("; ");
        md += `- [${cat.label}](${BASE_URL}${cat.path}.md): ${issueSummary || "Same-day bench repair with 90-day warranty."}\n`;
      }
      md += `\n`;
    }

    // Technical Guides
    const visiblePosts = blogPosts.filter(
      (post) => !matchesExcludedPath(`/blog/${post.slug}`, excludePaths)
    );
    if (visiblePosts.length > 0) {
      md += `## Technical Repair Guides\n\n`;
      for (const post of visiblePosts) {
        const desc =
          post.seo?.aiSummary || post.excerpt || "Step-by-step diagnostic and bench procedure.";
        md += `- [${post.title}](${BASE_URL}/blog/${post.slug}.md): ${desc}\n`;
      }
      md += `\n`;
    }

    md += `## Online Actions\n\n`;
    if (!matchesExcludedPath("/schedule-repair", excludePaths)) {
      md += `- [Online Repair Intake & Estimate](${BASE_URL}/schedule-repair.md): Interactive wizard for priority bench service and instant pricing.\n`;
    }
    if (!matchesExcludedPath("/repair-status", excludePaths)) {
      md += `- [Live Repair Status Tracker](${BASE_URL}/repair-status): Real-time ticket lookup by ticket ID (e.g. SFD-10001) and customer phone number.\n`;
    }
    md += `\n`;

    // Custom admin Markdown sections / new feature links
    if (settings?.llmsCustomSections?.trim()) {
      md += `${settings.llmsCustomSections.trim()}\n\n`;
    }

    // Agentic Discovery & Protocol endpoints
    md += `## Agentic Discovery & Protocols (ARD · MCP · A2A)\n\n`;
    md += `- [ARD Catalog Manifest](${BASE_URL}/.well-known/ard.json): Agentic Resource Discovery (v0.91) catalog listing MCP, A2A, OpenAPI, and Markdown resources.\n`;
    md += `- [Remote MCP Server Card](${BASE_URL}/.well-known/mcp/server-card.json): Streamable HTTP Model Context Protocol server at \`${BASE_URL}/api/mcp\`.\n`;
    md += `- [A2A v1.0 Agent Card](${BASE_URL}/.well-known/agent-card.json): Agent2Agent protocol card and JSON-RPC endpoint at \`${BASE_URL}/api/a2a\`.\n`;
    md += `- [OpenAPI 3.1 Specification](${BASE_URL}/api/openapi.json): Machine-readable API schema for repair pricing and store locations.\n\n`;

    // 5. Optional Section
    md += `## Optional\n\n`;
    md += `- [Full Knowledge Base (llms-full.txt)](${BASE_URL}/llms-full.txt): Complete single-file catalog, repair prices, common issues, FAQs, and locations.\n`;
    if (!matchesExcludedPath("/faq", excludePaths)) {
      md += `- [Full Business FAQs](${BASE_URL}/faq.md): Detailed questions on 90-day warranties, data security, turnarounds, and diagnostic fees.\n`;
    }
    if (!matchesExcludedPath("/review", excludePaths)) {
      md += `- [Customer Reviews & Ratings](${BASE_URL}/review.md): Verified customer feedback and ratings across all 3 West Philadelphia stores.\n`;
    }
    md += `- [Complete XML Sitemap](${BASE_URL}/sitemap.xml): Machine-readable index of all published URLs.\n`;

    return new NextResponse(md, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=60, stale-while-revalidate=300",
        "Link": `<${BASE_URL}/llms.txt>; rel="self", <${BASE_URL}/.well-known/ard.json>; rel="ard", <${BASE_URL}/sitemap.xml>; rel="alternate"; type="application/xml"`,
      },
    });
  } catch (error) {
    console.error("Failed to generate /llms.txt v2:", error);
    return new NextResponse(
      "# SmartFoneDoctor\n\n> Philadelphia's Electronics Repair Laboratory.\n\nWebsite: https://smartfonedoctor.com\n",
      {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
      }
    );
  }
}
