// Server-side only: the stores shown on the store finder (Admin > Settings > Branches),
// enriched with live Google ratings & review counts from PostgreSQL (GmbProfile / Pull Live Google API).
// Shared by /, /locations/i/book-repair, /about, /review, the page editor and /preview.
import prisma from "@/lib/prisma";
import { getStoreBranchesAction } from "@/actions/settings";
import { STORES } from "@/lib/stores";
import type { MapStore } from "@/components/locator/InteractiveMap";

export const LOCATIONS_PATH = "/locations/i/book-repair";

export const CANONICAL_52ND_CID = "1224574144326701657";
export const CANONICAL_52ND_MAPS_URL = `https://maps.google.com/?cid=${CANONICAL_52ND_CID}`;

export interface StoreGoogleMetrics {
  rating: number;
  reviewsCount: number;
  googlePlaceId?: string;
  googleCid?: string;
  gmbUrl?: string;
}

const STORE_CODE_TO_ID: Record<string, number> = {
  nd_st: 1,
  lancaster_4016: 2,
  lancaster_4060: 3,
};

/**
 * Verified Google Business Profile baselines per store (used only when live DB
 * hasn't been synced via "Pull Live Google API" or edited in Admin yet).
 */
export const STORE_GOOGLE_BASELINES: Record<number, StoreGoogleMetrics> = {
  1: {
    rating: 4.9,
    reviewsCount: 60,
    googleCid: CANONICAL_52ND_CID,
    gmbUrl: CANONICAL_52ND_MAPS_URL,
  },
  2: {
    rating: 5.0,
    reviewsCount: 13,
    gmbUrl: "https://maps.google.com/?q=4016+Lancaster+Ave,+Philadelphia,+PA+19104",
  },
  3: {
    rating: 4.3,
    reviewsCount: 35,
    gmbUrl: "https://maps.google.com/?q=4060+Lancaster+Ave,+Philadelphia,+PA+19104",
  },
};

const LEGACY_SEED_COUNTS: Record<number, { rating: number; reviewsCount: number }> = {
  1: { rating: 4.8, reviewsCount: 50 },
  2: { rating: 4.6, reviewsCount: 89 },
  3: { rating: 4.5, reviewsCount: 61 },
};

export function isPlaceholderPlaceId(placeId?: string | null): boolean {
  const clean = (placeId ?? "").trim();
  if (!clean) return true;
  return clean.startsWith("ChIJ_sfd_") || clean.includes("TGxokR");
}

function isUntouchedLegacySeed(
  storeId: number,
  placeId: string | null | undefined,
  rating: number,
  reviewsCount: number
): boolean {
  const legacy = LEGACY_SEED_COUNTS[storeId];
  if (!legacy) return false;
  return (
    isPlaceholderPlaceId(placeId) &&
    reviewsCount === legacy.reviewsCount &&
    Math.abs(rating - legacy.rating) < 0.01
  );
}

/**
 * Reads live Google Business Profile ratings, review counts, and real Place IDs
 * from PostgreSQL (`gmb_profiles`, updated by Admin > Local SEO > "Pull Live Google API"
 * or manual edits). Falls back cleanly to verified Google baselines if not synced yet.
 */
export async function getLiveStoreMetricsById(): Promise<Record<number, StoreGoogleMetrics>> {
  const result: Record<number, StoreGoogleMetrics> = {
    1: { ...STORE_GOOGLE_BASELINES[1] },
    2: { ...STORE_GOOGLE_BASELINES[2] },
    3: { ...STORE_GOOGLE_BASELINES[3] },
  };

  try {
    const profiles = await prisma.gmbProfile.findMany({
      select: {
        storeCode: true,
        googlePlaceId: true,
        googleCid: true,
        rating: true,
        reviewsCount: true,
      },
    });

    for (const p of profiles) {
      const storeId = STORE_CODE_TO_ID[p.storeCode];
      if (!storeId) continue;

      const dbRating = Number(p.rating);
      const dbCount = Number(p.reviewsCount);
      const baseline = STORE_GOOGLE_BASELINES[storeId];

      const validDbMetrics =
        Number.isFinite(dbRating) &&
        dbRating > 0 &&
        Number.isFinite(dbCount) &&
        dbCount >= 0 &&
        !isUntouchedLegacySeed(storeId, p.googlePlaceId, dbRating, dbCount);

      const cleanPlaceId = isPlaceholderPlaceId(p.googlePlaceId)
        ? undefined
        : p.googlePlaceId?.trim();

      const rawCid = (p.googleCid ?? "").trim();
      const cleanCid =
        !rawCid || rawCid === "15243892090"
          ? baseline.googleCid
          : rawCid;

      result[storeId] = {
        rating: validDbMetrics ? Number(dbRating.toFixed(1)) : baseline.rating,
        reviewsCount: validDbMetrics ? dbCount : baseline.reviewsCount,
        googlePlaceId: cleanPlaceId,
        googleCid: cleanCid,
        gmbUrl: cleanCid ? `https://maps.google.com/?cid=${cleanCid}` : baseline.gmbUrl,
      };
    }
  } catch {
    // Database unavailable at build time — verified baselines remain in place.
  }

  return result;
}

export function summarizeStoreMetrics(
  metricsById: Record<number, StoreGoogleMetrics>
): { totalReviews: number; avgRating: string } {
  const entries = Object.values(metricsById);
  const totalReviews = entries.reduce((sum, m) => sum + (m.reviewsCount || 0), 0);
  const weightedSum = entries.reduce(
    (sum, m) => sum + (m.rating || 0) * Math.max(1, m.reviewsCount || 0),
    0
  );
  const weightDenom = entries.reduce((sum, m) => sum + Math.max(1, m.reviewsCount || 0), 0);
  const avg = weightDenom > 0 ? weightedSum / weightDenom : 4.7;
  return { totalReviews, avgRating: avg.toFixed(1) };
}

export async function getLocationStores() {
  const [res, liveMetrics] = await Promise.all([
    getStoreBranchesAction(),
    getLiveStoreMetricsById(),
  ]);
  const branches = res.success && res.data && res.data.length > 0 ? res.data : STORES;
  const mapStores: MapStore[] = branches.map((b) => {
    const metrics = liveMetrics[b.id] ?? STORE_GOOGLE_BASELINES[b.id] ?? STORE_GOOGLE_BASELINES[1];
    return {
      id: b.id,
      name: b.name,
      hours: b.businessHours || "Open today 10:00 am - 7:00 pm",
      address: b.address,
      cityStateZip: b.cityStateZip,
      phone: b.phone,
      lat: b.id === 1 ? 39.9575 : b.id === 2 ? 39.9628 : 39.9634,
      lng: b.id === 1 ? -75.2263 : b.id === 2 ? -75.2045 : -75.2058,
      ...(metrics.googlePlaceId ? { gmbPlaceId: metrics.googlePlaceId } : {}),
      gmbRating: metrics.rating,
      gmbReviewsCount: metrics.reviewsCount,
      gmbUrl:
        b.gmbUrl && !b.gmbUrl.includes("15243892090")
          ? b.gmbUrl
          : metrics.gmbUrl || b.gmbUrl,
    };
  });
  return { branches, mapStores };
}
