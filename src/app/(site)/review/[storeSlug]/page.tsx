"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { STORES, StoreLocation } from "@/lib/stores";
import {
  useQrTracking,
  type TrackingChannelId,
  type ChannelMetric,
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

// Customer-facing names: shoppers know "Google", not "Google Business Profile".
const CHANNEL_NAME: Record<TrackingChannelId, string> = {
  gmb: "Google",
  apple: "Apple Maps",
  yelp: "Yelp",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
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
): { id?: string; code: string; discount: string } {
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

  return {
    code: `PHL${storeId}-${channelId.toUpperCase().slice(0, 3)}5`,
    discount: "$5 Off",
  };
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
  const [clickedChannel, setClickedChannel] =
    useState<TrackingChannelId | null>(null);
  const [unlockedPerk, setUnlockedPerk] = useState<{
    code: string;
    discount: string;
  } | null>(null);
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
    recordQrScan(storeId, deviceOs, source, linkId);
  }, [storeId, recordQrScan]);

  const activeChannels = liveChannels ?? byStore[storeId]?.channels ?? byStore[1]?.channels;
  const activeCoupons =
    liveCoupons.length > 0
      ? liveCoupons
      : hookCoupons.filter((c) => c.active && (c.storeId === storeId || c.storeId === "all"));

  // Listen for return-to-tab (visibilitychange) after customer opens IG/TikTok/Google app
  useEffect(() => {
    if (!clickedChannel || unlockedPerk) return;
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && clickedChannel) {
        const matched = resolveMatchingCoupon(activeCoupons, clickedChannel, storeId);
        setUnlockedPerk({ code: matched.code, discount: matched.discount });
        recordChannelClick(storeId, clickedChannel, true, `Perk: ${matched.code}`, {
          incrementClick: false,
          deviceOs: scanMetaRef.current.deviceOs,
          source: scanMetaRef.current.source,
          linkId: scanMetaRef.current.linkId,
          couponId: matched.id,
        });
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [clickedChannel, unlockedPerk, storeId, activeCoupons, recordChannelClick]);

  const handleDestinationClick = (
    channelId: TrackingChannelId,
    url: string
  ) => {
    setClickedChannel(channelId);
    setUnlockedPerk(null);
    recordChannelClick(storeId, channelId, false, "Outbound QR Click", {
      incrementClick: true,
      deviceOs: scanMetaRef.current.deviceOs,
      source: scanMetaRef.current.source,
      linkId: scanMetaRef.current.linkId,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Low-rating path: track the click but never attach a reward prompt.
  const handlePlainReviewClick = (channelId: TrackingChannelId, url: string) => {
    recordChannelClick(storeId, channelId, false, "Outbound QR Click", {
      incrementClick: true,
      deviceOs: scanMetaRef.current.deviceOs,
      source: scanMetaRef.current.source,
      linkId: scanMetaRef.current.linkId,
    });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleConfirmFollowOrReview =(channelId: TrackingChannelId) => {
    const targetChannel = clickedChannel ?? channelId;
    const matched = resolveMatchingCoupon(activeCoupons, targetChannel, storeId);
    setUnlockedPerk({ code: matched.code, discount: matched.discount });
    recordChannelClick(storeId, targetChannel, true, `Perk: ${matched.code}`, {
      incrementClick: false,
      deviceOs: scanMetaRef.current.deviceOs,
      source: scanMetaRef.current.source,
      linkId: scanMetaRef.current.linkId,
      couponId: matched.id,
    });
  };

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

  const reviewItems: Array<{
    id: TrackingChannelId;
    sub: string;
    url: string;
  }> = [
    {
      id: "gmb",
      sub: "Write a review on Google Maps",
      url:
        activeChannels?.gmb?.destinationUrl ||
        store.gmbUrl ||
        "https://maps.google.com/?cid=1224574144326701657",
    },
    {
      id: "apple",
      sub: "Rate us on your iPhone",
      url:
        activeChannels?.apple?.destinationUrl ||
        `https://maps.apple.com/?q=${encodeURIComponent(`SmartFoneDoctor ${store.address} Philadelphia`)}`,
    },
    {
      id: "yelp",
      sub: "Write a review on Yelp",
      url:
        activeChannels?.yelp?.destinationUrl ||
        "https://www.yelp.com/biz/smart-fone-doctor-philadelphia",
    },
  ];

  const socialItems: Array<{
    id: TrackingChannelId;
    sub: string;
    reward: string;
    url: string;
  }> = [
    {
      id: "instagram",
      sub: activeChannels?.instagram?.handleOrTarget || "@smartfonedoctor.philly",
      reward: resolveMatchingCoupon(activeCoupons, "instagram", storeId).discount,
      url:
        activeChannels?.instagram?.destinationUrl ||
        "https://www.instagram.com/smartfonedoctor.philly",
    },
    {
      id: "tiktok",
      sub: activeChannels?.tiktok?.handleOrTarget || "@smartfonedoctor",
      reward: resolveMatchingCoupon(activeCoupons, "tiktok", storeId).discount,
      url:
        activeChannels?.tiktok?.destinationUrl ||
        "https://www.tiktok.com/@smartfonedoctor",
    },
    {
      id: "facebook",
      sub: activeChannels?.facebook?.handleOrTarget || "fb.com/smartfonedoctorphilly",
      reward: resolveMatchingCoupon(activeCoupons, "facebook", storeId).discount,
      url:
        activeChannels?.facebook?.destinationUrl ||
        "https://www.facebook.com/smartfonedoctorphilly",
    },
  ];

  // When every social channel gives the same reward, say it once in the
  // section heading instead of repeating a chip on each row.
  const sharedReward =
    new Set(socialItems.map((s) => s.reward)).size === 1
      ? socialItems[0].reward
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

        {/* Reward unlocked */}
        {unlockedPerk && (
          <div
            role="status"
            aria-live="polite"
            className="mx-5 mt-5 p-4 rounded-[10px] border border-dashed border-[#86efac] bg-[#f0fdf4] text-[#14532d]"
          >
            <p className="text-[13px] font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              You unlocked {unlockedPerk.discount}
            </p>
            <p className="mt-1 text-[12px] text-[#166534]">
              Show this code at the counter at {store.address}.
            </p>
            <p className="mt-3 text-center font-mono text-[20px] font-semibold tracking-[0.08em] bg-white rounded-[6px] py-2">
              {unlockedPerk.code}
            </p>
          </div>
        )}

        {/* Came back from a channel — confirm to claim */}
        {clickedChannel && !unlockedPerk && (
          <div className="mx-5 mt-5 p-3.5 rounded-[10px] bg-[#f6f7f8] flex items-center justify-between gap-3">
            <p className="text-[13px] text-[#111111]">
              Done on {CHANNEL_NAME[clickedChannel]}?
              <span className="block text-[12px] text-[#5f6368]">
                Claim your counter reward.
              </span>
            </p>
            <button
              type="button"
              onClick={() => handleConfirmFollowOrReview(clickedChannel)}
              className="h-[36px] px-4 rounded-[8px] bg-[#111111] text-white text-[13px] font-medium shrink-0 cursor-pointer"
            >
              Claim reward
            </button>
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
                    onClick={() => handlePlainReviewClick(item.id, item.url)}
                    className="h-[36px] pl-1.5 pr-3 rounded-full border border-[#e5e7eb] bg-white hover:bg-[#f9fafb] inline-flex items-center gap-2 text-[13px] text-[#111111] cursor-pointer transition-colors"
                  >
                    <span className="scale-[0.8] origin-center -my-1">
                      <ChannelBrandBadge channelId={item.id} />
                    </span>
                    {CHANNEL_NAME[item.id]}
                  </button>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* 4–5 stars: public review sites, then social follows */
          <div className="py-5 flex flex-col gap-6">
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
                      onClick={() => handleDestinationClick(item.id, item.url)}
                      className={rowClass}
                    >
                      <ChannelBrandBadge channelId={item.id} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">
                          {CHANNEL_NAME[item.id]}
                        </span>
                        <span className="block text-[12px] text-[#5f6368] truncate">
                          {item.sub}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 text-[#9ca3af] shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="follow-heading">
              <div className="px-5 mb-2 flex items-baseline justify-between gap-2">
                <h2 id="follow-heading" className="text-[14px] font-semibold">
                  Follow us
                </h2>
                <span className="text-[12px] font-medium text-[#15803d]">
                  {sharedReward
                    ? `Get ${sharedReward.toLowerCase()} today`
                    : "Unlock a reward today"}
                </span>
              </div>
              <ul className="mx-5 border border-[#e8e8e8] rounded-[10px] overflow-hidden divide-y divide-[#f0f0f0]">
                {socialItems.map((soc) => (
                  <li key={soc.id}>
                    <button
                      type="button"
                      onClick={() => handleDestinationClick(soc.id, soc.url)}
                      className={rowClass}
                    >
                      <ChannelBrandBadge channelId={soc.id} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-medium">
                          {CHANNEL_NAME[soc.id]}
                        </span>
                        <span className="block text-[12px] text-[#5f6368] truncate">
                          {soc.sub}
                        </span>
                      </span>
                      {!sharedReward && (
                        <span className="text-[12px] font-medium text-[#15803d] shrink-0">
                          {soc.reward}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-[#9ca3af] shrink-0" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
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
