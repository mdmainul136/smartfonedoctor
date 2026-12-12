"use server";

import { getGooglePlacesKey, hasGoogleBusinessOAuth } from "@/lib/integrationCredentials";

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/adminGuard";
import { Prisma, enum_leads_store } from "@prisma/client";
import {
  fetchGbpPerformanceLive,
  fetchGoogleNearbyCompetitorsLive,
  publishGbpLocalPostLive,
  resolveValidGbpAccessToken,
  type GbpStorePerformanceData,
  type LiveNearbyCompetitor,
} from "@/lib/externalApis";
import { triggerApiPullAction } from "@/actions/thirdPartyApis";

export interface GmbPostItem {
  id: string;
  profileId: string;
  storeCode: string;
  storeId: number;
  type: "Offer" | "Update";
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  couponCode?: string | null;
  publishedAt: string;
  views: number;
  clicks: number;
}

const STORE_CODE_TO_ID: Record<string, number> = {
  "nd_st": 1,
  "lancaster_4016": 2,
  "lancaster_4060": 3,
};

const STORE_ID_TO_CODE: Record<number, string> = {
  1: "nd_st",
  2: "lancaster_4016",
  3: "lancaster_4060",
};

const SEED_PROFILES = [
  {
    storeCode: "nd_st",
    storeName: "SmartFoneDoctor - 33 S 52nd St (West Philly)",
    googlePlaceId: null as string | null,
    googleCid: "1224574144326701657" as string | null,
    impressions: 3840,
    profileViews: 612,
    calls: 214,
    directions: 178,
    websiteClicks: 145,
    messages: 34,
    reviewsCount: 60,
    unrepliedReviews: 3,
    rating: 4.9,
  },
  {
    storeCode: "lancaster_4016",
    storeName: "SmartFoneDoctor - 4016 Lancaster Ave (University City)",
    googlePlaceId: null as string | null,
    googleCid: null as string | null,
    impressions: 2210,
    profileViews: 340,
    calls: 143,
    directions: 97,
    websiteClicks: 88,
    messages: 19,
    reviewsCount: 13,
    unrepliedReviews: 2,
    rating: 5.0,
  },
  {
    storeCode: "lancaster_4060",
    storeName: "SmartFoneDoctor - 4060 Lancaster Ave (Lancaster Express)",
    googlePlaceId: null as string | null,
    googleCid: null as string | null,
    impressions: 1760,
    profileViews: 265,
    calls: 98,
    directions: 74,
    websiteClicks: 64,
    messages: 12,
    reviewsCount: 35,
    unrepliedReviews: 1,
    rating: 4.3,
  },
];

const LEGACY_PLACEHOLDER_SEEDS: Record<
  string,
  { rating: number; reviewsCount: number; cid: string }
> = {
  nd_st: { rating: 4.8, reviewsCount: 50, cid: "15243892090" },
  lancaster_4016: { rating: 4.6, reviewsCount: 89, cid: "14839201923" },
  lancaster_4060: { rating: 4.5, reviewsCount: 61, cid: "13902910291" },
};

const SEED_POSTS = [
  {
    storeCode: "nd_st",
    type: "Offer",
    title: "$15 Off Any iPhone 15 / 16 Pro Screen Repair",
    body: "Cracked your iPhone screen? Stop by our 33 S 52nd St flagship shop in West Philly for a 30-minute OEM-grade replacement and get a free tempered glass protector.",
    ctaLabel: "Book online",
    ctaUrl: "https://smartfonedoctor.com/locations",
    couponCode: "PHILLY15",
    views: 412,
    clicks: 29,
  },
  {
    storeCode: "nd_st",
    type: "Update",
    title: "Same-Day PS5 & Xbox HDMI Port Replacement",
    body: "No signal on your TV? Our micro-soldering bench at 33 S 52nd St replaces damaged console HDMI ports the same day with a 90-day warranty.",
    ctaLabel: "Call now",
    ctaUrl: "tel:+12155982090",
    views: 318,
    clicks: 19,
  },
  {
    storeCode: "lancaster_4016",
    type: "Update",
    title: "Express 25-Minute Battery Swaps at 4016 Lancaster Ave",
    body: "Drop off your phone near University City & Drexel at 4016 Lancaster Ave and pick it up with 100% battery health in under 30 minutes.",
    ctaLabel: "Get directions",
    ctaUrl: "https://maps.google.com/?q=4016+Lancaster+Ave,+Philadelphia,+PA+19104",
    views: 245,
    clicks: 16,
  },
  {
    storeCode: "lancaster_4060",
    type: "Offer",
    title: "Free Diagnostic Check on Water-Damaged Devices",
    body: "Spilled coffee or water on your phone or MacBook? Bring it in to 4060 Lancaster Ave immediately—no diagnostic fee if we can't recover it.",
    ctaLabel: "Learn more",
    ctaUrl: "https://smartfonedoctor.com",
    couponCode: "RECOVER0",
    views: 190,
    clicks: 11,
  },
];

/**
 * Ensure GMB profiles and default posts exist in PostgreSQL
 */
async function ensureGmbSeedData() {
  const profileCount = await prisma.gmbProfile.count();
  if (profileCount === 0) {
    for (const p of SEED_PROFILES) {
      await prisma.gmbProfile.create({
        data: {
          storeCode: p.storeCode,
          storeName: p.storeName,
          googlePlaceId: p.googlePlaceId,
          googleCid: p.googleCid,
          impressions: p.impressions,
          profileViews: p.profileViews,
          calls: p.calls,
          directions: p.directions,
          websiteClicks: p.websiteClicks,
          messages: p.messages,
          reviewsCount: p.reviewsCount,
          unrepliedReviews: p.unrepliedReviews,
          rating: p.rating,
        },
      });
    }

    const profiles = await prisma.gmbProfile.findMany();
    const profileMap = new Map(profiles.map((pr) => [pr.storeCode, pr.id]));

    for (const post of SEED_POSTS) {
      const pId = profileMap.get(post.storeCode);
      if (pId) {
        await prisma.gmbPost.create({
          data: {
            profileId: pId,
            type: post.type,
            title: post.title,
            body: post.body,
            ctaLabel: post.ctaLabel,
            ctaUrl: post.ctaUrl,
            couponCode: post.couponCode,
            views: post.views,
            clicks: post.clicks,
          },
        });
      }
    }
    return;
  }

  // Auto-heal untouched legacy placeholder seed rows (fake TGxokR Place IDs, old CID 15243892090,
  // and old 50/89/61 seed counts) without ever overwriting real live API pulls or admin edits.
  const existing = await prisma.gmbProfile.findMany();
  for (const row of existing) {
    const seed = SEED_PROFILES.find((s) => s.storeCode === row.storeCode);
    const legacy = LEGACY_PLACEHOLDER_SEEDS[row.storeCode];
    if (!seed || !legacy) continue;

    const hasFakePlaceId =
      Boolean(row.googlePlaceId) &&
      (row.googlePlaceId!.includes("TGxokR") || row.googlePlaceId!.startsWith("ChIJ_sfd_"));
    const hasFakeCid = row.googleCid === legacy.cid;
    const isUntouchedLegacyCount =
      hasFakePlaceId &&
      row.reviewsCount === legacy.reviewsCount &&
      Math.abs(Number(row.rating) - legacy.rating) < 0.01;

    if (hasFakePlaceId || hasFakeCid || isUntouchedLegacyCount) {
      await prisma.gmbProfile
        .update({
          where: { id: row.id },
          data: {
            ...(hasFakePlaceId ? { googlePlaceId: null } : {}),
            ...(hasFakeCid ? { googleCid: seed.googleCid } : {}),
            ...(isUntouchedLegacyCount
              ? { reviewsCount: seed.reviewsCount, rating: seed.rating }
              : {}),
          },
        })
        .catch(() => {});
    }
  }
}

/**
 * Fetch all GMB posts across all stores or for a specific store
 */
export async function getGmbPostsAction(storeId?: number) {
  try {
    await ensureGmbSeedData();

    const gbpConn = await prisma.apiConnector
      .findUnique({ where: { id: "google-gbp" } })
      .catch(() => null);
    const hasGbpOAuth = hasGoogleBusinessOAuth(gbpConn) && Boolean(process.env.GOOGLE_GBP_LOCATION_NAME);

    const targetCode = storeId ? STORE_ID_TO_CODE[storeId] : undefined;
    const where = targetCode
      ? { profile: { storeCode: targetCode } }
      : {};

    const posts = await prisma.gmbPost.findMany({
      where,
      include: { profile: true },
      orderBy: { publishedAt: "desc" },
    });

    const serialized: GmbPostItem[] = posts.map((p) => ({
      id: p.id,
      profileId: p.profileId,
      storeCode: p.profile.storeCode,
      storeId: STORE_CODE_TO_ID[p.profile.storeCode] || 1,
      type: p.type as "Offer" | "Update",
      title: p.title,
      body: p.body,
      ctaLabel: p.ctaLabel,
      ctaUrl: p.ctaUrl,
      couponCode: p.couponCode,
      publishedAt: p.publishedAt.toISOString().split("T")[0],
      views: p.views,
      clicks: p.clicks,
    }));

    return { success: true, posts: serialized, hasGbpOAuth };
  } catch (err: unknown) {
    console.error("Failed to fetch GMB posts:", err);
    return { success: false, posts: [], hasGbpOAuth: false, error: err instanceof Error ? err.message : "Database error" };
  }
}

export interface CreateGmbPostInput {
  storeId: number;
  type: "Offer" | "Update";
  title: string;
  body: string;
  ctaLabel: string;
  ctaUrl: string;
  couponCode?: string;
}

/**
 * Create a new GMB post
 */
export async function createGmbPostAction(input: CreateGmbPostInput) {
  try {
    await requireAdmin();
    await ensureGmbSeedData();

    const storeCode = STORE_ID_TO_CODE[input.storeId] || "nd_st";
    const profile = await prisma.gmbProfile.findUnique({
      where: { storeCode },
    });

    if (!profile) {
      return { success: false, error: `GMB profile for store #${input.storeId} not found` };
    }

    const created = await prisma.gmbPost.create({
      data: {
        profileId: profile.id,
        type: input.type,
        title: input.title,
        body: input.body,
        ctaLabel: input.ctaLabel,
        ctaUrl: input.ctaUrl,
        couponCode: input.couponCode || null,
        views: 0,
        clicks: 0,
      },
      include: { profile: true },
    });

    revalidatePath("/admin/local-seo/posts");
    revalidatePath("/admin/listings/ai-visibility");
    revalidatePath("/llms.txt");

    const serialized: GmbPostItem = {
      id: created.id,
      profileId: created.profileId,
      storeCode: created.profile.storeCode,
      storeId: STORE_CODE_TO_ID[created.profile.storeCode] || 1,
      type: created.type as "Offer" | "Update",
      title: created.title,
      body: created.body,
      ctaLabel: created.ctaLabel,
      ctaUrl: created.ctaUrl,
      couponCode: created.couponCode,
      publishedAt: created.publishedAt.toISOString().split("T")[0],
      views: created.views,
      clicks: created.clicks,
    };

    let pushedLiveToGoogle = false;
    const gbpConn = await prisma.apiConnector
      .findUnique({ where: { id: "google-gbp" } })
      .catch(() => null);
    const tokenRes = await resolveValidGbpAccessToken(
      gbpConn?.apiKeyEncrypted,
      gbpConn?.apiSecretEncrypted
    );
    const locationName = process.env.GOOGLE_GBP_LOCATION_NAME;
    if (tokenRes.accessToken && locationName) {
      const pushRes = await publishGbpLocalPostLive({
        accessToken: tokenRes.accessToken,
        locationName,
        title: input.title,
        body: input.body,
        ctaUrl: input.ctaUrl,
        couponCode: input.couponCode,
        type: input.type,
        refreshToken: gbpConn?.apiSecretEncrypted,
      });
      pushedLiveToGoogle = pushRes.pushedLive;
      const newestToken = pushRes.rotatedAccessToken || (tokenRes.refreshed ? tokenRes.accessToken : undefined);
      if (newestToken && gbpConn) {
        await prisma.apiConnector
          .update({
            where: { id: "google-gbp" },
            data: { apiKeyEncrypted: newestToken, connected: true },
          })
          .catch(() => {});
      }
    }

    return { success: true, post: serialized, pushedLiveToGoogle };
  } catch (err: unknown) {
    console.error("Failed to create GMB post:", err);
    return { success: false, error: err instanceof Error ? err.message : "Database create failed" };
  }
}

/**
 * Delete a GMB post
 */
export async function deleteGmbPostAction(id: string) {
  try {
    await requireAdmin();
    await prisma.gmbPost.delete({ where: { id } });
    revalidatePath("/admin/local-seo/posts");
    revalidatePath("/admin/listings/ai-visibility");
    revalidatePath("/llms.txt");
    return { success: true };
  } catch (err: unknown) {
    console.error("Failed to delete GMB post:", err);
    return { success: false, error: err instanceof Error ? err.message : "Database delete failed" };
  }
}

const COMPETITORS_CACHE_KEY = "local-seo-competitors";
const GBP_INSIGHTS_CACHE_KEY = "local-seo-gbp-insights";

const STORE_ID_TO_LEAD_ENUM: Record<number, enum_leads_store> = {
  1: enum_leads_store.nd_st,
  2: enum_leads_store.lancaster_4016,
  3: enum_leads_store.lancaster_4060,
};

export interface GmbOverviewData {
  googlePlaceId?: string | null;
  googleCid?: string | null;
  hasPlacesApiKey: boolean;
  hasGbpOAuth: boolean;
  hasGbpInsights: boolean;
  impressions: number;
  profileViews: number;
  calls: number;
  directions: number;
  websiteClicks: number;
  messages: number;
  reviews: number;
  unrepliedReviews: number;
  rating: number;
  daysSinceLastPost: number;
  monthlyTrend: {
    month: string;
    searchViews: number;
    mapViews: number;
    calls: number;
    directions: number;
  }[];
  activeOffersCount: number;
  activeUpdatesCount: number;
  realLeads30d: number;
  realLeadTrend: { month: string; leads: number }[];
  topDemand: { term: string; count: number; source: "gbp" | "leads" }[];
  competitors: LiveNearbyCompetitor[];
  lastSyncedAt?: string | null;
}

/**
 * Fetch API-driven GMB & Local SEO overview for all stores or a specific location from PostgreSQL.
 * Zero guessed/extrapolated numbers: GBP Insights come only from GBP OAuth API, Competitors from
 * Google Places API, and Lead/Demand telemetry directly from PostgreSQL leads.
 */
export async function getGmbOverviewAction(storeId?: number): Promise<{
  success: boolean;
  data?: GmbOverviewData;
  error?: string;
}> {
  try {
    await ensureGmbSeedData();

    const targetCode = storeId ? STORE_ID_TO_CODE[storeId] : undefined;
    const leadStoreFilter = storeId ? STORE_ID_TO_LEAD_ENUM[storeId] : undefined;
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(now.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [profiles, activeBranches, gbpConn, compRow, insightsRow, recentLeads] = await Promise.all([
      prisma.gmbProfile.findMany({
        where: targetCode ? { storeCode: targetCode } : undefined,
        include: {
          posts: {
            orderBy: { publishedAt: "desc" },
            take: 5,
          },
        },
      }),
      prisma.storeBranch.findMany({
        where: { isActive: true },
        select: { id: true },
      }),
      prisma.apiConnector.findUnique({ where: { id: "google-gbp" } }).catch(() => null),
      prisma.taxonomyStore.findUnique({ where: { id: COMPETITORS_CACHE_KEY } }).catch(() => null),
      prisma.taxonomyStore.findUnique({ where: { id: GBP_INSIGHTS_CACHE_KEY } }).catch(() => null),
      prisma.lead
        .findMany({
          where: {
            ...(leadStoreFilter ? { store: leadStoreFilter } : {}),
            created_at: { gte: sixMonthsAgo },
          },
          select: { device: true, issue: true, created_at: true },
        })
        .catch(() => []),
    ]);

    const activeStoreCodes = new Set(
      activeBranches.map((b) => STORE_ID_TO_CODE[b.id]).filter(Boolean)
    );
    const scopedProfiles = targetCode
      ? profiles
      : activeStoreCodes.size > 0
      ? profiles.filter((p) => activeStoreCodes.has(p.storeCode))
      : profiles;

    // Same rules as the API sync screen, so both agree on what's connected.
    const hasPlacesApiKey = Boolean(getGooglePlacesKey(gbpConn));
    const hasGbpOAuth = hasGoogleBusinessOAuth(gbpConn);

    let totalReviews = 0;
    let totalUnrepliedReviews = 0;
    let weightedRatingSum = 0;
    let ratedProfileCount = 0;
    const allPosts: { type: string; publishedAt: Date }[] = [];

    for (const p of scopedProfiles) {
      const placeId = (p.googlePlaceId ?? "").trim();
      const isPlaceholder =
        !placeId || placeId.startsWith("ChIJ_sfd_") || placeId.includes("TGxokR");
      if (!isPlaceholder) {
        totalReviews += p.reviewsCount;
        totalUnrepliedReviews += p.unrepliedReviews;
        const numRating = p.rating ? Number(p.rating) : 0;
        if (numRating > 0) {
          weightedRatingSum += numRating;
          ratedProfileCount++;
        }
      }
      if (p.posts) {
        allPosts.push(...p.posts.map((post) => ({ type: post.type, publishedAt: post.publishedAt })));
      }
    }

    const avgRating =
      ratedProfileCount > 0 ? Number((weightedRatingSum / ratedProfileCount).toFixed(1)) : 0;

    allPosts.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
    let daysSinceLastPost = 0;
    if (allPosts.length > 0) {
      const diffMs = Date.now() - allPosts[0].publishedAt.getTime();
      daysSinceLastPost = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    }

    const activeOffersCount = allPosts.filter((p) => p.type === "Offer").length;
    const activeUpdatesCount = allPosts.filter((p) => p.type === "Update").length;

    // Real 6-month website repair leads from PostgreSQL
    const leadMonthBuckets: { key: string; label: string; leads: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      leadMonthBuckets.push({
        key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: d.toLocaleDateString("en-US", { month: "short" }),
        leads: 0,
      });
    }
    let realLeads30d = 0;
    const demandCounts = new Map<string, number>();
    for (const l of recentLeads) {
      if (l.created_at >= thirtyDaysAgo) realLeads30d++;
      const k = `${l.created_at.getFullYear()}-${String(l.created_at.getMonth() + 1).padStart(2, "0")}`;
      const bucket = leadMonthBuckets.find((b) => b.key === k);
      if (bucket) bucket.leads++;
      const label = [l.device, l.issue].filter(Boolean).join(" — ").trim();
      if (label) demandCounts.set(label, (demandCounts.get(label) || 0) + 1);
    }

    // Real GBP Performance API insights (populated only by GBP OAuth sync)
    const insightsPayload = insightsRow?.data as
      | { syncedAt?: string; byStore?: Record<string, GbpStorePerformanceData> }
      | undefined;
    const targetIds = storeId ? [storeId] : [1, 2, 3];
    const matchedPerf = targetIds
      .map((sid) => insightsPayload?.byStore?.[String(sid)])
      .filter((v): v is GbpStorePerformanceData => Boolean(v));

    const hasGbpInsights = matchedPerf.length > 0;
    let impressions = 0;
    let profileViews = 0;
    let calls = 0;
    let directions = 0;
    let websiteClicks = 0;
    const gbpTrendMap = new Map<
      string,
      { month: string; searchViews: number; mapViews: number; calls: number; directions: number }
    >();
    const gbpKeywordMap = new Map<string, number>();

    if (hasGbpInsights) {
      for (const perf of matchedPerf) {
        impressions += perf.impressions;
        profileViews += perf.profileViews;
        calls += perf.calls;
        directions += perf.directions;
        websiteClicks += perf.websiteClicks;
        for (const pt of perf.monthlyTrend || []) {
          const prev = gbpTrendMap.get(pt.month) || {
            month: pt.month,
            searchViews: 0,
            mapViews: 0,
            calls: 0,
            directions: 0,
          };
          prev.searchViews += pt.searchViews;
          prev.mapViews += pt.mapViews;
          prev.calls += pt.calls;
          prev.directions += pt.directions;
          gbpTrendMap.set(pt.month, prev);
        }
        for (const kw of perf.searchKeywords || []) {
          gbpKeywordMap.set(kw.term, (gbpKeywordMap.get(kw.term) || 0) + kw.impressions);
        }
      }
    }

    const topDemand: { term: string; count: number; source: "gbp" | "leads" }[] =
      gbpKeywordMap.size > 0
        ? Array.from(gbpKeywordMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([term, count]) => ({ term, count, source: "gbp" as const }))
        : Array.from(demandCounts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([term, count]) => ({ term, count, source: "leads" as const }));

    const compPayload = compRow?.data as
      | { syncedAt?: string; byStore?: Record<string, LiveNearbyCompetitor[]> }
      | undefined;
    const compListRaw = compPayload?.byStore?.[String(storeId || 1)] || [];
    const seenComp = new Set<string>();
    const competitors: LiveNearbyCompetitor[] = [];
    for (const c of compListRaw) {
      const key = c.name.toLowerCase();
      if (!seenComp.has(key)) {
        seenComp.add(key);
        competitors.push(c);
      }
    }

    return {
      success: true,
      data: {
        googlePlaceId: profiles[0]?.googlePlaceId ?? null,
        googleCid: profiles[0]?.googleCid ?? null,
        hasPlacesApiKey,
        hasGbpOAuth,
        hasGbpInsights,
        impressions,
        profileViews,
        calls,
        directions,
        websiteClicks,
        messages: 0,
        reviews: totalReviews,
        unrepliedReviews: totalUnrepliedReviews,
        rating: avgRating,
        daysSinceLastPost,
        monthlyTrend: Array.from(gbpTrendMap.values()),
        activeOffersCount,
        activeUpdatesCount,
        realLeads30d,
        realLeadTrend: leadMonthBuckets.map(({ label, leads }) => ({
          month: label,
          leads,
        })),
        topDemand,
        competitors: competitors.slice(0, 4),
        lastSyncedAt: compPayload?.syncedAt || insightsPayload?.syncedAt || null,
      },
    };
  } catch (err: unknown) {
    console.error("Failed to get GMB overview:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Database fetch failed",
    };
  }
}

export interface UpdateGmbProfileInput {
  storeId: number;
  googlePlaceId?: string;
  googleCid?: string;
  rating?: number;
  reviewsCount?: number;
  unrepliedReviews?: number;
  impressions?: number;
  profileViews?: number;
  calls?: number;
  directions?: number;
  websiteClicks?: number;
  messages?: number;
}

/**
 * Update Google Business Profile metrics & identifiers for a store in PostgreSQL
 */
export async function updateGmbProfileAction(input: UpdateGmbProfileInput): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireAdmin();
    await ensureGmbSeedData();

    const storeCode = STORE_ID_TO_CODE[input.storeId] || "nd_st";
    await prisma.gmbProfile.update({
      where: { storeCode },
      data: {
        ...(input.googlePlaceId !== undefined
          ? { googlePlaceId: input.googlePlaceId.trim() || null }
          : {}),
        ...(input.googleCid !== undefined
          ? { googleCid: input.googleCid.trim() || null }
          : {}),
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.reviewsCount !== undefined ? { reviewsCount: input.reviewsCount } : {}),
        ...(input.unrepliedReviews !== undefined
          ? { unrepliedReviews: input.unrepliedReviews }
          : {}),
        ...(input.impressions !== undefined ? { impressions: input.impressions } : {}),
        ...(input.profileViews !== undefined ? { profileViews: input.profileViews } : {}),
        ...(input.calls !== undefined ? { calls: input.calls } : {}),
        ...(input.directions !== undefined ? { directions: input.directions } : {}),
        ...(input.websiteClicks !== undefined ? { websiteClicks: input.websiteClicks } : {}),
        ...(input.messages !== undefined ? { messages: input.messages } : {}),
      },
    });

    if (input.rating !== undefined || input.reviewsCount !== undefined) {
      await prisma.locations
        .updateMany({
          where: { store_code: storeCode },
          data: {
            ...(input.rating !== undefined ? { google_rating: input.rating } : {}),
            ...(input.reviewsCount !== undefined ? { total_reviews: input.reviewsCount } : {}),
          },
        })
        .catch(() => {});
    }

    revalidatePath("/admin/local-seo");
    revalidatePath("/");
    revalidatePath("/locations");
    revalidatePath("/locations/i/book-repair");
    revalidatePath("/about");
    revalidatePath("/review");
    revalidatePath("/repairs");
    return { success: true };
  } catch (err: unknown) {
    console.error("Failed to update GMB profile:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save GMB metrics",
    };
  }
}

/**
 * Pull live metrics, Place ID, and reviews from Google Places API into PostgreSQL
 */
export async function pullLiveGoogleMetricsAction(storeId?: number): Promise<{
  success: boolean;
  data?: GmbOverviewData;
  warning?: string;
  error?: string;
}> {
  try {
    await requireAdmin();
    const gbpConn = await prisma.apiConnector.findUnique({ where: { id: "google-gbp" } });
    // An OAuth token stored after Google sign-in is not a Places key; don't send it as one.
    const apiKey = getGooglePlacesKey(gbpConn);

    if (!apiKey && !hasGoogleBusinessOAuth(gbpConn)) {
      return {
        success: false,
        error:
          "Add your Google Places API Key or connect GBP OAuth in Directory Listings → API & Auto-Sync (or GOOGLE_MAPS_API_KEY in .env) to pull live data from Google.",
      };
    }

    const pullRes = await triggerApiPullAction("google-gbp");

    // 1. Pull real nearby competitors via Google Places API
    if (apiKey) {
      const compResults = await Promise.all(
        [1, 2, 3].map(async (sid) => {
          const r = await fetchGoogleNearbyCompetitorsLive(apiKey, sid);
          return [String(sid), r.success ? r.competitors : []] as const;
        })
      );
      const byStore = Object.fromEntries(compResults);
      await prisma.taxonomyStore.upsert({
        where: { id: COMPETITORS_CACHE_KEY },
        update: {
          data: {
            syncedAt: new Date().toISOString(),
            byStore,
          } as unknown as Prisma.InputJsonValue,
        },
        create: {
          id: COMPETITORS_CACHE_KEY,
          data: {
            syncedAt: new Date().toISOString(),
            byStore,
          } as unknown as Prisma.InputJsonValue,
        },
      });
    }

    // 2. Pull real GBP Performance metrics (impressions, calls, directions, website clicks, keywords) if OAuth connected
    const oauthRes = await resolveValidGbpAccessToken(
      gbpConn?.apiKeyEncrypted,
      gbpConn?.apiSecretEncrypted
    );
    if (oauthRes.accessToken) {
      const perf = await fetchGbpPerformanceLive(oauthRes.accessToken);
      if (perf.ok) {
        const byStorePerf: Record<string, GbpStorePerformanceData> = {};
        for (const [sidStr, data] of Object.entries(perf.byStore)) {
          byStorePerf[sidStr] = data;
          const storeCode = STORE_ID_TO_CODE[Number(sidStr)];
          if (storeCode) {
            await prisma.gmbProfile
              .updateMany({
                where: { storeCode },
                data: {
                  impressions: data.impressions,
                  profileViews: data.profileViews,
                  calls: data.calls,
                  directions: data.directions,
                  websiteClicks: data.websiteClicks,
                },
              })
              .catch(() => {});
          }
        }
        await prisma.taxonomyStore.upsert({
          where: { id: GBP_INSIGHTS_CACHE_KEY },
          update: {
            data: {
              syncedAt: new Date().toISOString(),
              byStore: byStorePerf,
            } as unknown as Prisma.InputJsonValue,
          },
          create: {
            id: GBP_INSIGHTS_CACHE_KEY,
            data: {
              syncedAt: new Date().toISOString(),
              byStore: byStorePerf,
            } as unknown as Prisma.InputJsonValue,
          },
        });
      }
    }

    const overview = await getGmbOverviewAction(storeId);
    return {
      success: overview.success,
      data: overview.data,
      warning: pullRes.warningMessage,
      error: overview.error,
    };
  } catch (err: unknown) {
    console.error("pullLiveGoogleMetricsAction error:", err);
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to pull live Google metrics",
    };
  }
}
