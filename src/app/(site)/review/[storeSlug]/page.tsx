"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { STORES, StoreLocation } from "@/lib/stores";
import {
  useQrTracking,
  channelDisplayName,
  channelPlatform,
  sortChannels,
  PLATFORM_PRESETS,
  type TrackingChannelId,
  type ChannelMetric,
  type ChannelPlatform,
  type CouponCode,
} from "@/lib/qrTracking";
import { ChannelBrandBadge } from "@/components/Dashboard/QrCodeSvg";
import { Star, Check, ChevronRight, MapPin, Phone } from "lucide-react";
import { getPublicStandeeDataAction } from "@/actions/reviews";

const SLUG_TO_STORE_ID: Record<string, number> = {
  "phl-01": 1,
  "phl-02": 2,
  "phl-03": 3,
  "1": 1,
  "2": 2,
  "3": 3,
};

const STORE_BASELINE_RATING: Record<number, { rating: number; reviews: number }> = {
  1: { rating: 4.9, reviews: 60 },
  2: { rating: 5.0, reviews: 13 },
  3: { rating: 4.3, reviews: 35 },
};

const STAR_LABELS: Record<number, string> = {
  5: "Thank you! A quick review helps neighbors find us.",
  4: "Thanks! A quick review helps neighbors find us.",
  3: "What could we have done better? Your note goes straight to the store manager.",
  2: "We're sorry. Tell the store manager what happened and we'll make it right.",
  1: "We're sorry. Tell the store manager what happened and we'll make it right.",
};

function parseQuerySource(
  raw: string | null
): "Counter QR Standee" | "SMS Invite Link" | "Receipt QR" {
  const clean = (raw || "").toLowerCase();
  if (clean === "sms") return "SMS Invite Link";
  if (clean === "receipt" || clean === "receipt-qr") return "Receipt QR";
  return "Counter QR Standee";
}

function resolveMatchingCoupon(
  coupons: CouponCode[],
  channelId: TrackingChannelId,
  storeId: number
): { id?: string; code: string; discount: string } | null {
  const exact = coupons.find(
    (c) => c.active && c.channelId === channelId && c.storeId === storeId
  );
  if (exact) return { id: exact.id, code: exact.code, discount: exact.discount };

  const storeAny = coupons.find(
    (c) => c.active && c.channelId === "all" && c.storeId === storeId
  );
  if (storeAny) return { id: storeAny.id, code: storeAny.code, discount: storeAny.discount };

  const channelAny = coupons.find(
    (c) => c.active && c.channelId === channelId && c.storeId === "all"
  );
  if (channelAny) return { id: channelAny.id, code: channelAny.code, discount: channelAny.discount };

  const globalAny = coupons.find(
    (c) => c.active && c.channelId === "all" && c.storeId === "all"
  );
  if (globalAny) return { id: globalAny.id, code: globalAny.code, discount: globalAny.discount };

  // No active promo code covers this channel: offer no reward rather than
  // inventing a code the counter staff have never seen.
  return null;
}

// ---------------------------------------------------------------------------
// Visit memory (per phone, per branch). iPhone users leave this page for
// Instagram/Google and often come back by scanning the QR again, so progress
// and earned codes live in localStorage instead of React state alone.
// ---------------------------------------------------------------------------
type HubProgress = {
  done: TrackingChannelId[];
  perks: Partial<Record<TrackingChannelId, { code: string; discount: string }>>;
  savedAt: number;
};

const EMPTY_PROGRESS: HubProgress = { done: [], perks: {}, savedAt: 0 };
const PROGRESS_TTL_MS = 24 * 60 * 60 * 1000; // codes stay visible for a day
const RESCAN_WINDOW_MS = 30 * 60 * 1000; // repeat scans within 30 min aren't counted

const progressKey = (storeId: number) => `sfd-review-hub:${storeId}`;
const scanKey = (storeId: number) => `sfd-review-scan:${storeId}`;

function loadProgress(storeId: number): HubProgress {
  try {
    const raw = localStorage.getItem(progressKey(storeId));
    if (!raw) return EMPTY_PROGRESS;
    const parsed = JSON.parse(raw) as HubProgress;
    if (!parsed.savedAt || Date.now() - parsed.savedAt > PROGRESS_TTL_MS) {
      localStorage.removeItem(progressKey(storeId));
      return EMPTY_PROGRESS;
    }
    return {
      done: Array.isArray(parsed.done) ? parsed.done : [],
      perks: parsed.perks ?? {},
      savedAt: parsed.savedAt,
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

function saveProgress(storeId: number, progress: HubProgress) {
  try {
    localStorage.setItem(
      progressKey(storeId),
      JSON.stringify({ ...progress, savedAt: Date.now() })
    );
  } catch {
    // Private mode / storage full: the page still works, just without memory.
  }
}

/** True when this phone already scanned this branch recently. Also stamps the scan. */
function isRepeatScan(storeId: number): boolean {
  try {
    const last = Number(localStorage.getItem(scanKey(storeId)) || 0);
    const repeat = last > 0 && Date.now() - last < RESCAN_WINDOW_MS;
    if (!repeat) localStorage.setItem(scanKey(storeId), String(Date.now()));
    return repeat;
  } catch {
    return false;
  }
}

function RowEnd({ done, open }: { done: boolean; open?: boolean }) {
  if (done) {
    return (
      <span className="w-6 h-6 rounded-full bg-[#dcfce7] text-[#15803d] flex items-center justify-center shrink-0">
        <Check className="w-3.5 h-3.5" aria-label="Done" />
      </span>
    );
  }
  return (
    <ChevronRight
      className={`w-4 h-4 text-[#9ca3af] shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
      aria-hidden="true"
    />
  );
}

export default function CustomerQrReviewHubPage() {
  const params = useParams<{ storeSlug: string }>();
  const rawSlug = params?.storeSlug || "phl-01";
  const storeId = SLUG_TO_STORE_ID[rawSlug.toLowerCase()] ?? 1;
  const initialStore = STORES.find((s) => s.id === storeId) ?? STORES[0];

  const [store, setStore] = useState<StoreLocation>(initialStore);
  const [liveRating, setLiveRating] = useState<number>(
    STORE_BASELINE_RATING[storeId]?.rating ?? 4.9
  );
  const [liveReviewsCount, setLiveReviewsCount] = useState<number>(
    STORE_BASELINE_RATING[storeId]?.reviews ?? 60
  );
  const [liveChannels, setLiveChannels] = useState<
    Record<TrackingChannelId, ChannelMetric> | null
  >(null);
  const [liveCoupons, setLiveCoupons] = useState<CouponCode[]>([]);

  const { byStore, coupons: hookCoupons, recordQrScan, recordChannelClick, recordShieldIntercept } =
    useQrTracking();

  const [selectedStars, setSelectedStars] = useState<number>(5);
  // Progress survives leaving for Instagram/Google and re-scanning the QR.
  const [progress, setProgress] = useState<HubProgress>(EMPTY_PROGRESS);
  const [openSocial, setOpenSocial] = useState<TrackingChannelId | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [shieldMessage, setShieldMessage] = useState("");
  const [shieldPhone, setShieldPhone] = useState("");
  const [shieldSubmitted, setShieldSubmitted] = useState(false);

  const scanMetaRef = useRef<{
    deviceOs: "iOS (iPhone)" | "Android";
    source: "Counter QR Standee" | "SMS Invite Link" | "Receipt QR";
    linkId?: string;
  }>({
    deviceOs: "iOS (iPhone)",
    source: "Counter QR Standee",
  });
  const scanRecordedRef = useRef(false);

  // Load live store branch, live Google rating/reviews, real editable channel URLs, and active coupons
  useEffect(() => {
    let active = true;
    async function loadStandeeData() {
      try {
        const res = await getPublicStandeeDataAction(storeId);
        if (!active || !res.success || !res.data) return;
        const d = res.data;
        setStore((prev) => ({
          ...prev,
          name: d.store.name,
          address: d.store.address,
          cityStateZip: d.store.cityStateZip,
          phone: d.store.phone,
          gmbUrl: d.store.gmbUrl || prev.gmbUrl,
        }));
        setLiveRating(d.rating);
        setLiveReviewsCount(d.reviewsCount);
        setLiveChannels(d.channels);
        setLiveCoupons(d.coupons);
      } catch (err) {
        console.error("Failed to load live standee data:", err);
      }
    }
    void loadStandeeData();
    return () => {
      active = false;
    };
  }, [storeId]);

  // Record the QR scan once per visit with real device OS, query source (?src=...), and linkId (?link=...)
  useEffect(() => {
    if (scanRecordedRef.current) return;
    scanRecordedRef.current = true;
    const isAndroid =
      typeof navigator !== "undefined" && /android/i.test(navigator.userAgent);
    const deviceOs: "iOS (iPhone)" | "Android" = isAndroid ? "Android" : "iOS (iPhone)";
    const search =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const source = parseQuerySource(search?.get("src") ?? null);
    const linkId = search?.get("link")?.trim() || undefined;

    scanMetaRef.current = { deviceOs, source, linkId };
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setProgress(loadProgress(storeId));

    // Re-scanning is how customers "go back" on iPhone, so a repeat scan
    // from the same phone within the window isn't counted again.
    if (isRepeatScan(storeId)) return;
    recordQrScan(storeId, deviceOs, source, linkId);
  }, [storeId, recordQrScan]);

  const updateProgress = (next: HubProgress) => {
    setProgress(next);
    saveProgress(storeId, next);
  };

  const activeChannels = liveChannels ?? byStore[storeId]?.channels ?? byStore[1]?.channels;
  const activeCoupons =
    liveCoupons.length > 0
      ? liveCoupons
      : hookCoupons.filter((c) => c.active && (c.storeId === storeId || c.storeId === "all"));

  const trackOutbound = (channelId: TrackingChannelId) =>
    recordChannelClick(storeId, channelId, false, "Outbound QR Click", {
      incrementClick: true,
      deviceOs: scanMetaRef.current.deviceOs,
      source: scanMetaRef.current.source,
      linkId: scanMetaRef.current.linkId,
    });

  // Review sites carry no reward (review incentives break Google/Yelp policy):
  // open the site, track the click, tick the row.
  const handleReviewClick = (channelId: TrackingChannelId, url: string) => {
    trackOutbound(channelId);
    if (!progress.done.includes(channelId)) {
      updateProgress({ ...progress, done: [...progress.done, channelId] });
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Social follows: reveal the code *before* leaving, so the customer never
  // has to find their way back. Staff check the follow at the counter.
  const handleRevealSocial = (channelId: TrackingChannelId) => {
    setOpenSocial((cur) => (cur === channelId ? null : channelId));
    if (progress.perks[channelId]) return;
    const matched = resolveMatchingCoupon(activeCoupons, channelId, storeId);
    if (!matched) return;
    updateProgress({
      ...progress,
      perks: {
        ...progress.perks,
        [channelId]: { code: matched.code, discount: matched.discount },
      },
    });
    recordChannelClick(storeId, channelId, true, `Perk: ${matched.code}`, {
      incrementClick: false,
      deviceOs: scanMetaRef.current.deviceOs,
      source: scanMetaRef.current.source,
      linkId: scanMetaRef.current.linkId,
      couponId: matched.id,
    });
  };

  const handleOpenSocial = (channelId: TrackingChannelId, url: string) => {
    trackOutbound(channelId);
    if (!progress.done.includes(channelId)) {
      updateProgress({ ...progress, done: [...progress.done, channelId] });
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Codes for channels the customer actually went to — shown at the top when
  // they return or re-scan. One card per distinct code (channels can share one).
  const earnedPerks = progress.done
    .map((id) => progress.perks[id])
    .filter((p): p is { code: string; discount: string } => Boolean(p))
    .filter((p, i, all) => all.findIndex((q) => q.code === p.code) === i);

  const handleShieldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordShieldIntercept(
      storeId,
      selectedStars,
      shieldPhone ? `Callback: ${shieldPhone}` : "Manager Recovery Requested",
      shieldMessage,
      {
        deviceOs: scanMetaRef.current.deviceOs,
        source: scanMetaRef.current.source,
      }
    );
    setShieldSubmitted(true);
  };

  // Built from the branch's channel list in admin: hidden ones are skipped,
  // order follows admin, and each lands in its group by category.
  type HubItem = {
    id: TrackingChannelId;
    name: string;
    platform: ChannelPlatform;
    sub: string;
    url: string;
    reward: string | null;
  };

  const visibleChannels = sortChannels(activeChannels ?? {}).filter((ch) => !ch.hidden);

  const toItem = (ch: ChannelMetric): HubItem | null => {
    const platform = channelPlatform(ch);
    // Google keeps a working fallback (the branch's Maps link) when no URL is set.
    const url = ch.destinationUrl || (ch.id === "gmb" ? store.gmbUrl : "");
    if (!url) return null;
    const isReview = ch.category === "Review Directory";
    return {
      id: ch.id,
      name: channelDisplayName(ch),
      platform,
      sub: isReview
        ? PLATFORM_PRESETS[platform].reviewHint || ch.handleOrTarget || "Leave a review"
        : ch.handleOrTarget,
      url,
      reward: isReview
        ? null
        : resolveMatchingCoupon(activeCoupons, ch.id, storeId)?.discount ?? null,
    };
  };

  const reviewItems = visibleChannels
    .filter((ch) => ch.category === "Review Directory")
    .map(toItem)
    .filter((i): i is HubItem => i !== null);

  const socialItems = visibleChannels
    .filter((ch) => ch.category === "Social Follow")
    .map(toItem)
    .filter((i): i is HubItem => i !== null);

  // When every social channel gives the same reward, say it once in the
  // section heading instead of repeating a chip on each row.
  const rewards = socialItems.map((s) => s.reward);
  const sharedReward =
    rewards.length > 0 && rewards[0] && rewards.every((r) => r === rewards[0])
      ? rewards[0]
      : null;

  const rowClass =
    "w-full min-h-[60px] px-4 py-3 bg-white hover:bg-[#f9fafb] active:bg-[#f3f4f6] flex items-center gap-3 text-left transition-colors cursor-pointer";

  return (
    <div className="min-h-screen bg-[#f6f7f8] text-[#111111] flex flex-col items-center sm:justify-center pb-24 sm:px-4 sm:py-10">
      <main className="w-full max-w-[440px] bg-white sm:border sm:border-[#e8e8e8] sm:rounded-[14px] overflow-hidden">
        {/* Store identity */}
        <header className="px-5 pt-6 pb-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[20px] font-semibold tracking-[-0.02em]">
                SmartFoneDoctor
              </h1>
              <p className="mt-1 flex items-center gap-1 text-[13px] text-[#5f6368]">
                <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{store.address}, Philadelphia</span>
              </p>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 text-[14px] font-semibold tabular-nums">
                {liveRating.toFixed(1)}
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
              </span>
              <span className="block text-[11px] text-[#5f6368] tabular-nums">
                {liveReviewsCount.toLocaleString()} reviews
              </span>
            </div>
          </div>
        </header>

        {/* Rating */}
        <section className="px-5 pb-6 border-b border-[#eeeeee]">
          <h2 id="rate-heading" className="text-[16px] font-semibold">
            How was your repair today?
          </h2>
          <div
            role="radiogroup"
            aria-labelledby="rate-heading"
            className="mt-3 flex items-center gap-1"
          >
            {[1, 2, 3, 4, 5].map((star) => {
              const filled = star <= selectedStars;
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={star === selectedStars}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  onClick={() => {
                    setSelectedStars(star);
                    setShieldSubmitted(false);
                  }}
                  className="w-11 h-11 -ml-1 first:ml-0 rounded-full flex items-center justify-center cursor-pointer transition-transform active:scale-90 focus-visible:outline-2 focus-visible:outline-[#111111]"
                >
                  <Star
                    className={`w-8 h-8 transition-colors ${
                      filled
                        ? "fill-amber-400 text-amber-400"
                        : "fill-transparent text-[#d1d5db]"
                    }`}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[13px] text-[#5f6368] leading-snug" aria-live="polite">
            {STAR_LABELS[selectedStars]}
          </p>
        </section>

        {/* Saved codes — still here after coming back or re-scanning */}
        {earnedPerks.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mx-5 mt-5 p-4 rounded-[10px] border border-dashed border-[#86efac] bg-[#f0fdf4] text-[#14532d]"
          >
            <p className="text-[13px] font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              Your reward{earnedPerks.length > 1 ? "s" : ""}
            </p>
            <p className="mt-1 text-[12px] text-[#166534]">
              Show at the counter at {store.address} along with your follow.
              Saved on this phone for 24 hours.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {earnedPerks.map((p) => (
                <div
                  key={p.code}
                  className="bg-white rounded-[6px] px-3 py-2 flex items-center justify-between gap-3"
                >
                  <span className="font-mono text-[18px] font-semibold tracking-[0.08em]">
                    {p.code}
                  </span>
                  <span className="text-[12px] font-medium">{p.discount}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {selectedStars <= 3 ? (
          /* 1–3 stars: private note to the store manager */
          <div className="p-5">
            {shieldSubmitted ? (
              <div className="p-4 rounded-[10px] bg-[#f0fdf4] text-[#14532d]">
                <p className="text-[14px] font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Sent to the store manager
                </p>
                <p className="text-[13px] mt-1 leading-relaxed text-[#166534]">
                  Thanks for telling us. The {store.address} manager will call or
                  text you shortly to make this right.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleShieldSubmit}
                toolname="request_store_manager_callback"
                tooldescription="Send private repair feedback directly to the SmartFoneDoctor Philadelphia store manager for a priority callback."
                className="flex flex-col gap-4"
              >
                <div>
                  <label
                    htmlFor="shield-note"
                    className="block text-[13px] font-medium mb-1.5"
                  >
                    What happened?
                  </label>
                  <textarea
                    id="shield-note"
                    name="feedback"
                    rows={4}
                    required
                    value={shieldMessage}
                    onChange={(e) => setShieldMessage(e.target.value)}
                    placeholder="e.g. I waited longer than I was quoted…"
                    toolparamtitle="Feedback Details"
                    toolparamdescription="Summary of the customer issue or repair experience requiring manager follow-up."
                    className="w-full px-3 py-2.5 rounded-[8px] border border-[#d1d5db] text-[15px] sm:text-[14px] focus:outline-none focus:border-[#111111] resize-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="shield-phone"
                    className="block text-[13px] font-medium mb-1.5"
                  >
                    Phone number
                    <span className="font-normal text-[#5f6368]"> · so the manager can call you back</span>
                  </label>
                  <input
                    id="shield-phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    value={shieldPhone}
                    onChange={(e) => setShieldPhone(e.target.value)}
                    placeholder="(215) 555-0199"
                    toolparamtitle="Callback Phone Number"
                    toolparamdescription="Customer phone number where the Philadelphia store manager should call or text back."
                    className="w-full h-[44px] px-3 rounded-[8px] border border-[#d1d5db] text-[15px] sm:text-[14px] focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <button
                  type="submit"
                  className="h-[46px] w-full rounded-[8px] bg-[#111111] hover:bg-[#222222] text-white text-[14px] font-medium cursor-pointer"
                >
                  Send to store manager
                </button>
              </form>
            )}

            {/* Public reviews stay available at every rating. Hiding them
                from unhappy customers ("review gating") breaks Google's
                review policy. */}
            {reviewItems.length > 0 && (
            <section aria-labelledby="public-review-heading" className="mt-6">
              <h2
                id="public-review-heading"
                className="text-[12px] text-[#5f6368] mb-2"
              >
                Prefer to post a public review?
              </h2>
              <div className="flex flex-wrap gap-2">
                {reviewItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleReviewClick(item.id, item.url)}
                    className="h-[36px] pl-1.5 pr-3 rounded-full border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] inline-flex items-center gap-2 text-[13px] text-[#111111] cursor-pointer transition-colors"
                  >
                    <span className="scale-[0.8] origin-center -my-1">
                      <ChannelBrandBadge channelId={item.id} platform={item.platform} />
                    </span>
                    {item.name}
                  </button>
                ))}
              </div>
            </section>
            )}
          </div>
        ) : (
          /* 4–5 stars: public review sites, then social follows */
          <div className="py-5 flex flex-col gap-6">
            {reviewItems.length > 0 && (
            <section aria-labelledby="review-heading">
              <div className="px-5 mb-2 flex items-baseline justify-between gap-2">
                <h2 id="review-heading" className="text-[14px] font-semibold">
                  Leave a review
                </h2>
                <span className="text-[12px] text-[#5f6368]">about 15 seconds</span>
              </div>
              <ul className="mx-5 border border-[#e8e8e8] rounded-[10px] overflow-hidden divide-y divide-[#f0f0f0]">
                {reviewItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleReviewClick(item.id, item.url)}
                      className={rowClass}
                    >
                      <ChannelBrandBadge channelId={item.id} platform={item.platform} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">
                          {item.name}
                        </span>
                        <span className="block text-[12px] text-[#5f6368] truncate">
                          {progress.done.includes(item.id) ? "Opened · thank you!" : item.sub}
                        </span>
                      </span>
                      <RowEnd done={progress.done.includes(item.id)} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
            )}

            {socialItems.length > 0 && (
            <section aria-labelledby="follow-heading">
              <div className="px-5 mb-2 flex items-baseline justify-between gap-2">
                <h2 id="follow-heading" className="text-[14px] font-semibold">
                  Follow us
                </h2>
                {rewards.some(Boolean) && (
                  <span className="text-[12px] font-medium text-[#15803d]">
                    {sharedReward
                      ? `Get ${sharedReward.toLowerCase()} today`
                      : "Unlock a reward today"}
                  </span>
                )}
              </div>
              <ul className="mx-5 border border-[#e8e8e8] rounded-[10px] overflow-hidden divide-y divide-[#f0f0f0]">
                {socialItems.map((soc) => {
                  const isOpen = openSocial === soc.id;
                  const perk = progress.perks[soc.id];
                  const done = progress.done.includes(soc.id);
                  return (
                    <li key={soc.id}>
                      <button
                        type="button"
                        aria-expanded={soc.reward ? isOpen : undefined}
                        onClick={() =>
                          // No reward on this channel: nothing to reveal, just open it.
                          soc.reward
                            ? handleRevealSocial(soc.id)
                            : handleOpenSocial(soc.id, soc.url)
                        }
                        className={rowClass}
                      >
                        <ChannelBrandBadge channelId={soc.id} platform={soc.platform} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-medium">
                            {soc.name}
                          </span>
                          <span className="block text-[12px] text-[#5f6368] truncate">
                            {soc.sub}
                          </span>
                        </span>
                        {!sharedReward && !done && soc.reward && (
                          <span className="text-[12px] font-medium text-[#15803d] shrink-0">
                            {soc.reward}
                          </span>
                        )}
                        <RowEnd done={done} open={isOpen} />
                      </button>

                      {isOpen && perk && (
                        <div className="px-4 pb-4 pt-1 bg-[#fafafa] border-t border-[#f0f0f0]">
                          <ol className="text-[12px] text-[#5f6368] list-decimal pl-4 space-y-0.5 marker:text-[#9ca3af]">
                            <li>Follow us on {soc.name}.</li>
                            <li>Show this code and your follow at the counter.</li>
                          </ol>
                          <div className="mt-3 bg-white border border-dashed border-[#86efac] rounded-[8px] px-3 py-2.5 flex items-center justify-between gap-3">
                            <span className="font-mono text-[18px] font-semibold tracking-[0.08em]">
                              {perk.code}
                            </span>
                            <span className="text-[12px] font-medium text-[#15803d]">
                              {perk.discount}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleOpenSocial(soc.id, soc.url)}
                            className="mt-3 h-[44px] w-full rounded-[8px] bg-[#111111] hover:bg-[#222222] text-white text-[14px] font-medium cursor-pointer"
                          >
                            Open {soc.name}
                          </button>
                          {isIos && (
                            <p className="mt-2 text-center text-[11px] text-[#5f6368]">
                              Come back anytime with ◀ Safari at the top-left.
                            </p>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
            )}

            {/* How to get back here — mostly an iPhone problem */}
            {progress.done.length > 0 && (
              <p className="mx-5 -mt-2 text-[12px] text-[#5f6368] leading-relaxed">
                {isIos ? (
                  <>
                    To come back, tap <strong className="font-medium text-[#111111]">◀ Safari</strong>{" "}
                    in the top-left corner, or just scan the QR again. Your
                    code is saved.
                  </>
                ) : (
                  <>Come back with your Back button or by scanning the QR again. Your code is saved.</>
                )}
              </p>
            )}
          </div>
        )}

        <footer className="px-5 py-4 border-t border-[#eeeeee] flex items-center justify-between text-[12px] text-[#5f6368]">
          <span>Questions about your repair?</span>
          <a
            href={`tel:${store.phone}`}
            className="inline-flex items-center gap-1 font-medium text-[#111111] tabular-nums hover:underline"
          >
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            {store.phone}
          </a>
        </footer>
      </main>
    </div>
  );
}
