"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useStoreContext } from "@/lib/storeContext";
import {
  useQrTracking,
  TrackingChannelId,
  PLATFORM_PRESETS,
  channelDisplayName,
  sortChannels,
  type ChannelCategory,
  type ChannelMetric,
  type ChannelPlatform,
  buildTrackedLinkPath,
  buildTrackedLinkUrl,
  formatRelativeEventTime,
  type TrackedLink,
  type CouponCode,
} from "@/lib/qrTracking";
import {
  getReviewsHubAction,
  replyToReviewAction,
  bulkReplyReviewsAction,
  toggleReviewFeaturedAction,
  createReviewAction,
  deleteReviewAction,
  markReviewSmsSentAction,
  syncLiveExternalReviewsAction,
  sendReviewInviteSmsAction,
  type AdminReview,
  type SmsCandidate,
  type ReviewPlatform,
} from "@/actions/reviews";
import {
  RealQrCodeSvg,
  ChannelBrandBadge,
} from "@/components/Dashboard/QrCodeSvg";
import {
  Star,
  ExternalLink,
  Copy,
  Check,
  CornerDownRight,
  Send,
  ShieldCheck,
  X,
  Globe,
  Trash2,
  Plus,
  RefreshCw,
  Pencil,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
} from "lucide-react";

type Platform = ReviewPlatform;
type WorkspaceTab = "inbox" | "campaigns" | "qr-tracking" | "sentiment";
type InboxFilter = "needs-reply" | "escalations" | "all" | "featured";
type ReplyTone = "seo-entity" | "manager-recovery" | "warranty-check";

type Review = AdminReview;

const PLATFORM_OPTIONS: ChannelPlatform[] = [
  "google",
  "apple",
  "yelp",
  "facebook",
  "instagram",
  "tiktok",
  "youtube",
  "x",
  "nextdoor",
  "other",
];

const REPLYABLE_VIA_API: Record<Platform, boolean> = {
  Google: true,
  Facebook: true,
  Trustpilot: true,
  Yelp: false,
};

const PLATFORM_URL: Record<Platform, string> = {
  Google: "https://business.google.com/reviews",
  Yelp: "https://biz.yelp.com",
  Trustpilot: "https://business.trustpilot.com",
  Facebook: "https://business.facebook.com",
};

function generateContextualReply(
  review: Review,
  storeAddress: string,
  tone: ReplyTone,
  storePhone?: string
): string {
  const first = review.reviewer.split(" ")[0];
  const phoneText = storePhone?.trim() ? ` at ${storePhone}` : "";

  if (tone === "manager-recovery") {
    return `Hi ${first}, I'm truly sorry your visit for your ${review.deviceService} took longer than quoted. That is not the standard we set at Smart Fone Doctor (${storeAddress}). Please call or text our store manager directly${phoneText}—we'd like to issue a $20 courtesy refund and priority VIP service on any future visit.`;
  }

  if (tone === "warranty-check") {
    return `Hi ${first}, thank you for letting us know about your ${review.deviceService}. Every repair at Smart Fone Doctor (${storeAddress}) is backed by our 90-day parts and labor warranty. Please bring your device back in at your convenience—no appointment needed—and our lead technician will replace the part free of charge in under 25 minutes.`;
  }

  if (review.rating <= 2) {
    return `Hi ${first}, we apologize that your ${review.deviceService} visit at ${storeAddress} didn't meet expectations. Every repair includes our 90-day warranty—please stop by or call${phoneText} so our manager can make this right immediately.`;
  }

  return `Thank you, ${first}! We're glad our technicians at Smart Fone Doctor (${storeAddress}) could complete your same-day ${review.deviceService} repair quickly. Remember all repairs include our 90-day warranty—see you next time in Philadelphia!`;
}

function Stars({
  rating,
  size = "w-3.5 h-3.5",
}: {
  rating: number;
  size?: string;
}) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={`${size} ${
            n <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-[#e5e7eb] text-[#e5e7eb]"
          }`}
        />
      ))}
    </span>
  );
}

export default function ReviewsPage() {
  const { stores, selectedStoreId, selectedStore, isAllStores } =
    useStoreContext();
  const {
    byStore,
    events,
    coupons,
    links,
    recordQrScan,
    recordChannelClick,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    addLink,
    updateLink,
    deleteLink,
    updateChannel,
    addChannel,
    setChannelHidden,
    reorderChannels,
    deleteChannel,
    resetDemoStats,
  } = useQrTracking();

  const storeShortName = isAllStores
    ? `All ${stores.length} Philly stores`
    : selectedStore.name.replace("SmartFoneDoctor - ", "");

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("inbox");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [smsQueue, setSmsQueue] = useState<SmsCandidate[]>([]);
  const [loadingHub, setLoadingHub] = useState(true);
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>("needs-reply");
  const [platformFilter, setPlatformFilter] = useState<Platform | "All">("All");
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [replyTone, setReplyTone] = useState<ReplyTone>("seo-entity");
  const [draft, setDraft] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [shieldEnabled, setShieldEnabled] = useState(true);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  const [showAddReviewModal, setShowAddReviewModal] = useState(false);
  const [newReviewer, setNewReviewer] = useState("");
  const [newDeviceService, setNewDeviceService] = useState("");
  const [newPlatform, setNewPlatform] = useState<Platform>("Google");
  const [newStoreId, setNewStoreId] = useState<number>(selectedStoreId);
  const [newRating, setNewRating] = useState<number>(5);
  const [newReviewText, setNewReviewText] = useState("");
  const [newFeatured, setNewFeatured] = useState<boolean>(true);
  const [savingReview, setSavingReview] = useState(false);
  const [syncingApis, setSyncingApis] = useState(false);

  useEffect(() => {
    let active = true;
    void getReviewsHubAction()
      .then((res) => {
        if (!active) return;
        if (res.success) {
          setReviews(res.reviews);
          setSmsQueue(res.smsQueue);
          if (res.googleMetrics) setGoogleMetrics(res.googleMetrics);
        } else if (res.error) {
          setNoticeBanner(res.error);
        }
      })
      .finally(() => {
        if (active) setLoadingHub(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // ── QR Tab: Coupon form & edit state ───────────────────────────────────────
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState("$5 Off");
  const [newCouponChannel, setNewCouponChannel] = useState<TrackingChannelId | "all">("all");
  const [newCouponExpiry, setNewCouponExpiry] = useState("");

  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [editCouponCode, setEditCouponCode] = useState("");
  const [editCouponDiscount, setEditCouponDiscount] = useState("$5 Off");
  const [editCouponChannel, setEditCouponChannel] = useState<TrackingChannelId | "all">("all");
  const [editCouponExpiry, setEditCouponExpiry] = useState("");

  // ── QR Tab: Link form & edit state ────────────────────────────────────────
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkSlug, setNewLinkSlug] = useState("");
  const [newLinkSource, setNewLinkSource] = useState<TrackedLink["source"]>("Counter QR");

  const [editingLinkId, setEditingLinkId] = useState<string | null>(null);
  const [editLinkLabel, setEditLinkLabel] = useState("");
  const [editLinkSlug, setEditLinkSlug] = useState("");
  const [editLinkSource, setEditLinkSource] = useState<TrackedLink["source"]>("Counter QR");
  const [editLinkStoreId, setEditLinkStoreId] = useState<number>(1);

  // ── QR Tab: Channel destination URL & handle editor state ──────────────────
  const [editingChannelId, setEditingChannelId] = useState<TrackingChannelId | null>(null);
  const [editChannelHandle, setEditChannelHandle] = useState("");
  const [editChannelUrl, setEditChannelUrl] = useState("");
  const [editChannelLabel, setEditChannelLabel] = useState("");
  const [confirmResetStats, setConfirmResetStats] = useState(false);

  // ── QR Tab: "New platform" form ───────────────────────────────────────────
  const [showChannelForm, setShowChannelForm] = useState(false);
  const [newChannelPlatform, setNewChannelPlatform] = useState<ChannelPlatform>("youtube");
  const [newChannelLabel, setNewChannelLabel] = useState(PLATFORM_PRESETS.youtube.name);
  const [newChannelCategory, setNewChannelCategory] = useState<ChannelCategory>(
    PLATFORM_PRESETS.youtube.category
  );
  const [newChannelHandle, setNewChannelHandle] = useState("");
  const [newChannelUrl, setNewChannelUrl] = useState("");
  const [savingChannel, setSavingChannel] = useState(false);
  const [confirmDeleteChannelId, setConfirmDeleteChannelId] = useState<string | null>(null);

  const pickNewChannelPlatform = (p: ChannelPlatform) => {
    setNewChannelPlatform(p);
    setNewChannelCategory(PLATFORM_PRESETS[p].category);
    setNewChannelLabel(p === "other" ? "" : PLATFORM_PRESETS[p].name);
  };

  const resetChannelForm = () => {
    setShowChannelForm(false);
    pickNewChannelPlatform("youtube");
    setNewChannelHandle("");
    setNewChannelUrl("");
  };

  const handleAddChannel = async () => {
    if (!newChannelLabel.trim() || !newChannelUrl.trim()) return;
    setSavingChannel(true);
    const res = await addChannel({
      storeId: isAllStores ? "all" : selectedStoreId,
      platform: newChannelPlatform,
      label: newChannelLabel.trim(),
      category: newChannelCategory,
      handleOrTarget: newChannelHandle.trim(),
      destinationUrl: newChannelUrl.trim(),
    });
    setSavingChannel(false);
    if (res.success) {
      setNoticeBanner(
        `Added ${newChannelLabel.trim()} to ${isAllStores ? "all branches" : selectedStore.address}. It's live on the standee.`
      );
      resetChannelForm();
    } else {
      setNoticeBanner(res.error || "Couldn't add the platform.");
    }
  };

  const channelScope = isAllStores ? "all" : selectedStoreId;

  const toggleChannelHidden = async (ch: { id: string; hidden?: boolean; label: string }) => {
    const res = await setChannelHidden({
      storeId: channelScope,
      channelId: ch.id,
      hidden: !ch.hidden,
    });
    setNoticeBanner(
      res.success
        ? `${ch.label} is now ${ch.hidden ? "shown" : "hidden"} on the standee.`
        : res.error || "Couldn't update the platform."
    );
  };

  /** Swap a channel with its neighbour inside its group, then save the full order. */
  const moveChannel = async (
    group: { id: string }[],
    index: number,
    direction: -1 | 1
  ) => {
    const target = index + direction;
    if (target < 0 || target >= group.length) return;
    const reordered = [...group];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    // Keep review sites before social profiles in the saved order.
    const otherGroup = allChannelsOrdered.filter(
      (c) => !group.some((g) => g.id === c.id)
    );
    const groupFirst = group.some((g) =>
      qrSummary.directoryChannels.some((d) => d.id === g.id)
    );
    const orderedIds = (groupFirst
      ? [...reordered, ...otherGroup]
      : [...otherGroup, ...reordered]
    ).map((c) => c.id);
    const res = await reorderChannels({ storeId: channelScope, orderedIds });
    if (!res.success) setNoticeBanner(res.error || "Couldn't reorder.");
  };

  const handleDeleteChannel = async (ch: { id: string; label: string }) => {
    const res = await deleteChannel({ storeId: channelScope, channelId: ch.id });
    setConfirmDeleteChannelId(null);
    if (editingChannelId === ch.id) setEditingChannelId(null);
    setNoticeBanner(
      res.success ? `Removed ${ch.label}. Its past stats are gone too.` : res.error || "Couldn't remove it."
    );
  };

  const handleAddCoupon = () => {
    if (!newCouponCode.trim()) return;
    addCoupon({
      code: newCouponCode.trim().toUpperCase(),
      discount: newCouponDiscount,
      channelId: newCouponChannel,
      storeId: isAllStores ? "all" : selectedStoreId,
      maxUses: null,
      expiresAt: newCouponExpiry || null,
      active: true,
    });
    setNewCouponCode("");
    setNewCouponExpiry("");
    setShowCouponForm(false);
    setNoticeBanner("Coupon code created and activated.");
  };

  const openEditCoupon = (c: CouponCode) => {
    setEditingCouponId(c.id);
    setEditCouponCode(c.code);
    setEditCouponDiscount(c.discount);
    setEditCouponChannel(c.channelId);
    setEditCouponExpiry(c.expiresAt || "");
  };

  const handleSaveEditCoupon = () => {
    if (!editingCouponId || !editCouponCode.trim()) return;
    updateCoupon(editingCouponId, {
      code: editCouponCode.trim().toUpperCase(),
      discount: editCouponDiscount,
      channelId: editCouponChannel,
      expiresAt: editCouponExpiry || null,
    });
    setEditingCouponId(null);
    setNoticeBanner("Promo code updated.");
  };

  const handleAddLink = () => {
    if (!newLinkLabel.trim()) return;
    const storeId = isAllStores ? 1 : selectedStoreId;
    const slug = newLinkSlug.trim().replace(/^\/+/, "") || `phl-0${storeId}`;
    addLink({ label: newLinkLabel.trim(), slug, source: newLinkSource, storeId });
    setNewLinkLabel("");
    setNewLinkSlug("");
    setShowLinkForm(false);
    setNoticeBanner("Tracked link added with unique source tracking URL.");
  };

  const openEditLink = (l: TrackedLink) => {
    setEditingLinkId(l.id);
    setEditLinkLabel(l.label);
    setEditLinkSlug(l.slug);
    setEditLinkSource(l.source);
    setEditLinkStoreId(l.storeId);
  };

  const handleSaveEditLink = () => {
    if (!editingLinkId || !editLinkLabel.trim()) return;
    updateLink(editingLinkId, {
      label: editLinkLabel.trim(),
      slug: editLinkSlug.trim().replace(/^\/+/, "") || `phl-0${editLinkStoreId}`,
      source: editLinkSource,
      storeId: editLinkStoreId,
    });
    setEditingLinkId(null);
    setNoticeBanner("Tracked link updated.");
  };

  const openEditChannel = (ch: {
    id: TrackingChannelId;
    handleOrTarget: string;
    destinationUrl: string;
    label: string;
  }) => {
    setEditingChannelId(ch.id);
    setEditChannelHandle(ch.handleOrTarget);
    setEditChannelUrl(ch.destinationUrl);
    setEditChannelLabel(ch.label);
  };

  const handleSaveEditChannel = () => {
    if (!editingChannelId || !editChannelUrl.trim()) return;
    updateChannel({
      storeId: isAllStores ? "all" : selectedStoreId,
      channelId: editingChannelId,
      handleOrTarget: editChannelHandle.trim(),
      destinationUrl: editChannelUrl.trim(),
      label: editChannelLabel.trim(),
    });
    setEditingChannelId(null);
    setNoticeBanner(
      `Updated ${channelNameById(editingChannelId)} for ${
        isAllStores ? "all 3 branches" : selectedStore.address
      }. Live on the standee now.`
    );
  };

  const storeAddressFor = (storeId: number) =>
    stores.find((s) => s.id === storeId)?.address ?? selectedStore.address;

  // Public Google rating (same source as the website, QR page and Local SEO),
  // weighted by review count when showing all stores.
  const [googleMetrics, setGoogleMetrics] = useState<
    Record<number, { rating: number; reviewsCount: number }>
  >({});
  const googleRating = useMemo(() => {
    const ids = isAllStores ? [1, 2, 3] : [selectedStoreId];
    let count = 0;
    let weighted = 0;
    for (const id of ids) {
      const m = googleMetrics[id];
      if (!m) continue;
      count += m.reviewsCount;
      weighted += m.rating * m.reviewsCount;
    }
    return count > 0 ? { rating: weighted / count, count } : null;
  }, [googleMetrics, isAllStores, selectedStoreId]);

  const storeReviews = useMemo(
    () =>
      isAllStores
        ? reviews
        : reviews.filter((r) => r.storeId === selectedStoreId),
    [reviews, isAllStores, selectedStoreId]
  );

  const stats = useMemo(() => {
    const total = storeReviews.length;
    const avg = total
      ? storeReviews.reduce((s, r) => s + r.rating, 0) / total
      : 0;
    const replied = storeReviews.filter((r) => r.reply).length;
    const escalations = storeReviews.filter(
      (r) => r.rating <= 2 && !r.reply
    ).length;
    const featured = storeReviews.filter((r) => r.featuredOnSite).length;
    const positiveUnreplied = storeReviews.filter(
      (r) => r.rating >= 4 && !r.reply && REPLYABLE_VIA_API[r.platform]
    ).length;

    return {
      total,
      avg,
      needsReply: total - replied,
      responseRate: total ? Math.round((replied / total) * 100) : 0,
      escalations,
      featured,
      positiveUnreplied,
    };
  }, [storeReviews]);

  // Every channel in scope, in display order. "All stores" follows branch 1's
  // order and adds any channel that exists only at another branch.
  const allChannelsOrdered = useMemo(() => {
    const targetIds = isAllStores ? [1, 2, 3] : [selectedStoreId];
    const merged: Record<string, ChannelMetric> = {};
    for (const sid of targetIds) {
      const st = byStore[sid];
      if (!st) continue;
      for (const ch of Object.values(st.channels)) {
        if (!merged[ch.id]) merged[ch.id] = ch;
      }
    }
    return sortChannels(merged);
  }, [byStore, isAllStores, selectedStoreId]);

  const channelNameById = (id: string) => {
    const ch = allChannelsOrdered.find((c) => c.id === id);
    return ch ? channelDisplayName(ch) : id;
  };

  // Aggregate QR & Social Flow Analytics for selectedStoreId or All 3 Stores
  const qrSummary = useMemo(() => {
    const targetIds = isAllStores ? [1, 2, 3] : [selectedStoreId];
    const channelOrder: TrackingChannelId[] = allChannelsOrdered.map((c) => c.id);

    let totalScans = 0;
    let iosScans = 0;
    let androidScans = 0;
    let counterQrScans = 0;
    let smsLinkClicks = 0;
    let shieldIntercepts = 0;

    const aggregatedChannels = channelOrder.map((cid) => {
      const base = allChannelsOrdered.find((c) => c.id === cid)!;
      let clicks = 0;
      let verifiedConversions = 0;
      targetIds.forEach((sid) => {
        const st = byStore[sid];
        if (st && st.channels[cid]) {
          clicks += st.channels[cid].clicks;
          verifiedConversions += st.channels[cid].verifiedConversions;
        }
      });
      return {
        ...base,
        clicks,
        verifiedConversions,
        convRate: clicks > 0 ? Math.round((verifiedConversions / clicks) * 100) : 0,
      };
    });

    targetIds.forEach((sid) => {
      const st = byStore[sid];
      if (st) {
        totalScans += st.totalScans;
        iosScans += st.iosScans;
        androidScans += st.androidScans;
        counterQrScans += st.counterQrScans;
        smsLinkClicks += st.smsLinkClicks;
        shieldIntercepts += st.shieldIntercepts;
      }
    });

    const directoryChannels = aggregatedChannels.filter(
      (c) => c.category === "Review Directory"
    );
    const socialChannels = aggregatedChannels.filter(
      (c) => c.category === "Social Follow"
    );

    const directoryClicks = directoryChannels.reduce((s, c) => s + c.clicks, 0);
    const directoryVerified = directoryChannels.reduce(
      (s, c) => s + c.verifiedConversions,
      0
    );
    const socialClicks = socialChannels.reduce((s, c) => s + c.clicks, 0);
    const socialVerified = socialChannels.reduce(
      (s, c) => s + c.verifiedConversions,
      0
    );

    const scopedEvents = isAllStores
      ? events
      : events.filter((e) => e.storeId === selectedStoreId);

    return {
      totalScans,
      iosScans,
      androidScans,
      iosPct: totalScans ? Math.round((iosScans / totalScans) * 100) : 68,
      counterQrScans,
      smsLinkClicks,
      shieldIntercepts,
      directoryChannels,
      socialChannels,
      directoryClicks,
      directoryVerified,
      socialClicks,
      socialVerified,
      scopedEvents,
    };
  }, [byStore, events, isAllStores, selectedStoreId, allChannelsOrdered]);

  const visibleReviews = useMemo(() => {
    const list = storeReviews.filter((r) => {
      if (platformFilter !== "All" && r.platform !== platformFilter)
        return false;
      if (inboxFilter === "needs-reply") return !r.reply;
      if (inboxFilter === "escalations") return r.rating <= 2;
      if (inboxFilter === "featured") return !!r.featuredOnSite;
      return true;
    });
    return [...list].sort((a, b) =>
      inboxFilter === "needs-reply"
        ? a.rating - b.rating || b.date.localeCompare(a.date)
        : b.date.localeCompare(a.date)
    );
  }, [storeReviews, inboxFilter, platformFilter]);

  const visibleSmsQueue = useMemo(
    () =>
      isAllStores
        ? smsQueue
        : smsQueue.filter((item) => item.storeId === selectedStoreId),
    [smsQueue, isAllStores, selectedStoreId]
  );

  const openReplyComposer = (review: Review) => {
    const defaultTone: ReplyTone =
      review.rating <= 2 ? "manager-recovery" : "seo-entity";
    setReplyingId(review.id);
    setReplyTone(defaultTone);
    const storePhoneFor = (storeId: number) =>
      stores.find((s) => s.id === storeId)?.phone || stores[0]?.phone;
    setDraft(
      review.reply?.text ??
        generateContextualReply(
          review,
          storeAddressFor(review.storeId),
          defaultTone,
          storePhoneFor(review.storeId)
        )
    );
    setCopied(false);
  };

  const handleToneChange = (review: Review, tone: ReplyTone) => {
    setReplyTone(tone);
    const storePhone =
      stores.find((s) => s.id === review.storeId)?.phone || stores[0]?.phone;
    setDraft(
      generateContextualReply(
        review,
        storeAddressFor(review.storeId),
        tone,
        storePhone
      )
    );
  };

  const publishReply = (id: number) => {
    const text = draft.trim();
    if (!text) return;
    const today = new Date().toISOString().slice(0, 10);
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, reply: { text, date: today } } : r))
    );
    setReplyingId(null);
    setDraft("");
    setNoticeBanner("Reply saved to database.");
    void replyToReviewAction(id, text);
  };

  const handleAutoReplyAllPositive = () => {
    const today = new Date().toISOString().slice(0, 10);
    const collected: { id: number; text: string }[] = [];
    setReviews((prev) =>
      prev.map((r) => {
        const inScope = isAllStores || r.storeId === selectedStoreId;
        if (
          inScope &&
          !r.reply &&
          r.rating >= 4 &&
          REPLYABLE_VIA_API[r.platform]
        ) {
          const replyText = generateContextualReply(
            r,
            storeAddressFor(r.storeId),
            "seo-entity"
          );
          collected.push({ id: r.id, text: replyText });
          return {
            ...r,
            reply: {
              text: replyText,
              date: today,
            },
          };
        }
        return r;
      })
    );
    if (collected.length > 0) {
      void bulkReplyReviewsAction(collected);
    }
    setNoticeBanner(
      `Saved ${collected.length} positive (4★–5★) review replies to database.`
    );
  };

  const toggleFeaturedOnSite = (id: number) => {
    setReviews((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, featuredOnSite: !r.featuredOnSite } : r
      )
    );
    void toggleReviewFeaturedAction(id);
  };

  const handleDeleteReview = (id: number) => {
    setReviews((prev) => prev.filter((r) => r.id !== id));
    if (replyingId === id) {
      setReplyingId(null);
      setDraft("");
    }
    void deleteReviewAction(id);
    setNoticeBanner("Review deleted from database.");
  };

  const handleCreateReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewer.trim() || !newReviewText.trim()) return;
    setSavingReview(true);
    const res = await createReviewAction({
      reviewer: newReviewer.trim(),
      deviceService: newDeviceService.trim() || "Device Repair",
      topicTag: "Customer feedback",
      rating: newRating,
      date: new Date().toISOString().slice(0, 10),
      text: newReviewText.trim(),
      storeId: newStoreId,
      platform: newPlatform,
      featuredOnSite: newFeatured,
    });
    if (res.success && res.review) {
      setReviews((prev) => [res.review!, ...prev]);
      setNewReviewer("");
      setNewDeviceService("");
      setNewReviewText("");
      setNewRating(5);
      setNewFeatured(true);
      setShowAddReviewModal(false);
      setNoticeBanner(`Saved review by ${res.review.reviewer} to database.`);
    } else if (res.error) {
      setNoticeBanner(res.error);
    }
    setSavingReview(false);
  };

  const handleSyncLiveApis = async () => {
    setSyncingApis(true);
    const res = await syncLiveExternalReviewsAction();
    if (res.success && res.reviews) {
      setReviews(res.reviews);
      if (res.smsQueue) setSmsQueue(res.smsQueue);
    }
    setNoticeBanner(res.message);
    setSyncingApis(false);
  };

  const handleSendSms = async (id: string) => {
    setSmsQueue((prev) =>
      prev.map((item) => (item.id === id ? { ...item, sent: true } : item))
    );
    const res = await sendReviewInviteSmsAction(id);
    setNoticeBanner(res.message);
  };

  const handleSendAllSms = () => {
    const pendingIds = visibleSmsQueue.filter((i) => !i.sent).map((i) => i.id);
    setSmsQueue((prev) =>
      prev.map((item) =>
        pendingIds.includes(item.id) ? { ...item, sent: true } : item
      )
    );
    if (pendingIds.length > 0) {
      void markReviewSmsSentAction(pendingIds);
    }
    setNoticeBanner("Marked pending review invites as sent.");
  };

  const handleSimulateLiveQrFlow = (channel: TrackingChannelId) => {
    recordQrScan(selectedStoreId, "iOS (iPhone)", "Counter QR Standee");
    recordChannelClick(
      selectedStoreId,
      channel,
      true,
      `Perk: PHL${selectedStoreId}-${channel.toUpperCase().slice(0, 3)}5`
    );
    setNoticeBanner(
      `Simulated live Counter QR scan + verified ${channel.toUpperCase()} action at ${
        selectedStore.address
      }.`
    );
  };

  return (
    <div className="flex-1 min-w-0 w-full px-4 sm:px-6 py-5 flex flex-col gap-5 overflow-x-hidden">
      {/* 1. HEADER & CLEAN TABS */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] font-semibold text-[#111111] tracking-tight">
                Reviews &amp; reputation
              </h1>
              <span className="text-[12px] text-[#5f6368] font-normal">
                · {storeShortName}
              </span>
            </div>
            <p className="text-[13px] text-[#5f6368] mt-0.5">
              Customer feedback, in-store QR links, and promo tracking
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Link
              href={`/review/phl-0${selectedStore.id}`}
              target="_blank"
              className="h-[30px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-[#f9f9f9] text-[12px] font-medium text-[#111111] inline-flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
              <span>Preview standee</span>
            </Link>

            <button
              type="button"
              onClick={handleSyncLiveApis}
              disabled={syncingApis}
              className="h-[30px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-[#f9f9f9] text-[12px] font-medium text-[#111111] inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#5f6368] ${syncingApis ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{syncingApis ? "Syncing…" : "Sync reviews"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setNewStoreId(isAllStores ? 1 : selectedStoreId);
                setShowAddReviewModal(true);
              }}
              className="h-[30px] px-3 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add review</span>
            </button>
          </div>
        </div>

        {/* Minimal Tab Navigation */}
        <nav
          aria-label="Reviews workspace tabs"
          className="flex items-center gap-6 border-b border-[#e5e7eb]"
        >
          {[
            {
              key: "inbox" as WorkspaceTab,
              label: "Reviews",
              count: stats.needsReply,
            },
            {
              key: "campaigns" as WorkspaceTab,
              label: "SMS Invites",
              count: visibleSmsQueue.filter((i) => !i.sent).length,
            },
            {
              key: "qr-tracking" as WorkspaceTab,
              label: "QR & Tracking",
            },
            {
              key: "sentiment" as WorkspaceTab,
              label: "Insights",
            },
          ].map((t) => {
            const active = workspaceTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setWorkspaceTab(t.key)}
                className={`py-2 text-[13px] border-b-2 -mb-px transition-colors cursor-pointer flex items-center gap-1.5 ${
                  active
                    ? "border-[#111111] text-[#111111] font-semibold"
                    : "border-transparent text-[#5f6368] hover:text-[#111111]"
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span className="text-[11px] font-mono px-1.5 py-0.2 rounded-full bg-[#f3f4f6] text-[#5f6368]">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {noticeBanner && (
        <div
          role="status"
          aria-live="polite"
          className="bg-[#f0fdf4] border border-[#bbf7d0] text-[#166534] rounded-[6px] px-3.5 py-2 flex items-center justify-between gap-3 text-[12px]"
        >
          <span>{noticeBanner}</span>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            aria-label="Dismiss notice"
            className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Review KPIs — the QR tab has its own funnel metrics instead */}
      {workspaceTab !== "qr-tracking" && (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#e8e8e8] rounded-[8px] p-3.5 flex flex-col justify-between">
          <span className="text-[12px] text-[#5f6368]">Google rating</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-[22px] font-semibold text-[#111111] tabular-nums leading-none">
              {googleRating ? googleRating.rating.toFixed(1) : "—"}
            </span>
            <span className="text-amber-500 text-[13px]">★</span>
            <span className="text-[12px] text-[#5f6368]">
              {googleRating
                ? `(${googleRating.count} on Google)`
                : "(loading)"}
            </span>
          </div>
          <span className="text-[11px] text-[#5f6368] mt-1">
            Inbox: {stats.total} reviews · avg {stats.avg.toFixed(1)}
          </span>
        </div>

        <div className="bg-white border border-[#e8e8e8] rounded-[8px] p-3.5 flex flex-col justify-between">
          <span className="text-[12px] text-[#5f6368]">Response rate</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-[22px] font-semibold text-[#111111] tabular-nums leading-none">
              {stats.responseRate}%
            </span>
            {stats.needsReply > 0 ? (
              <span className="text-[12px] text-[#b45309]">
                ({stats.needsReply} pending)
              </span>
            ) : (
              <span className="text-[12px] text-[#15803d]">All caught up</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-[#e8e8e8] rounded-[8px] p-3.5 flex flex-col justify-between">
          <span className="text-[12px] text-[#5f6368]">In-store scans</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-[22px] font-semibold text-[#111111] tabular-nums leading-none">
              {qrSummary.totalScans}
            </span>
            <span className="text-[12px] text-[#5f6368]">
              ({qrSummary.socialVerified} follows/reviews)
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#e8e8e8] rounded-[8px] p-3.5 flex flex-col justify-between">
          <span className="text-[12px] text-[#5f6368]">Private recoveries</span>
          <div className="flex items-baseline gap-1.5 mt-2">
            <span className="text-[22px] font-semibold text-[#111111] tabular-nums leading-none">
              {qrSummary.shieldIntercepts}
            </span>
            <span className="text-[12px] text-[#5f6368]">
              (1–3★ shielded)
            </span>
          </div>
        </div>
      </div>
      )}

      {/* ===================================================================
          TAB 1: REVIEW INBOX & AI SEO RESPONDER
      =================================================================== */}
      {workspaceTab === "inbox" && (
        <section
          aria-label="Customer reviews inbox"
          className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
        >
          {/* Filter Bar */}
          <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                {
                  id: "needs-reply" as InboxFilter,
                  label: "Needs reply",
                  count: stats.needsReply,
                },
                {
                  id: "escalations" as InboxFilter,
                  label: "1★–2★ Escalations",
                  count: storeReviews.filter((r) => r.rating <= 2).length,
                },
                {
                  id: "all" as InboxFilter,
                  label: "All reviews",
                  count: stats.total,
                },
                {
                  id: "featured" as InboxFilter,
                  label: "Featured on website",
                  count: stats.featured,
                },
              ].map((t) => {
                const active = inboxFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setInboxFilter(t.id)}
                    className={`h-[28px] px-2.5 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "bg-[#111111] text-white"
                        : "bg-[#f3f4f6] text-[#5f6368] hover:text-[#111111]"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span
                      className={`text-[11px] tabular-nums ${
                        active ? "text-white/80" : "text-[#5f6368]"
                      }`}
                    >
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                ["All", "Google", "Yelp", "Trustpilot", "Facebook"] as const
              ).map((p) => {
                const active = platformFilter === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPlatformFilter(p)}
                    className={`h-[28px] px-2.5 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors ${
                      active
                        ? "border border-[#111111] bg-white text-[#111111]"
                        : "border border-transparent text-[#5f6368] hover:text-[#111111]"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Review Rows */}
          {loadingHub ? (
            <div className="p-10 text-center text-[13px] text-[#5f6368]">
              Loading reviews from database…
            </div>
          ) : visibleReviews.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-[14px] font-medium text-[#111111]">
                No reviews match this filter
              </p>
              <p className="text-[12px] text-[#5f6368] mt-1">
                Switch filter tabs above to inspect other customer reviews.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#f2f2f2]">
              {visibleReviews.map((r) => {
                const isOpen = replyingId === r.id;
                const canReplyInline = REPLYABLE_VIA_API[r.platform];
                const branchAddr = storeAddressFor(r.storeId);

                return (
                  <article
                    key={r.id}
                    className="p-4 hover:bg-[#fafafa] transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[14px] font-semibold text-[#111111]">
                            {r.reviewer}
                          </span>
                          <Stars rating={r.rating} />
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#f3f4f6] text-[#111111] text-[11px] font-medium">
                            {r.platform}
                          </span>
                          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#f3f4f6] text-[#5f6368] text-[11px]">
                            {branchAddr}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-medium ${
                              r.rating <= 2
                                ? "bg-[#ffedea] text-[#831c1e]"
                                : "bg-[#dcfae5] text-[#04250e]"
                            }`}
                          >
                            {r.topicTag}
                          </span>
                          <span className="text-[12px] text-[#5f6368] tabular-nums">
                            · {r.date}
                          </span>
                        </div>

                        <p className="text-[13px] text-[#111111] mt-2 leading-relaxed max-w-3xl">
                          {r.text}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {r.rating >= 4 && (
                          <button
                            type="button"
                            onClick={() => toggleFeaturedOnSite(r.id)}
                            className={`h-[28px] px-2.5 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              r.featuredOnSite
                                ? "bg-[#dcfae5] text-[#04250e]"
                                : "border border-[#d1d5db] bg-white text-[#5f6368] hover:text-[#111111]"
                            }`}
                          >
                            <Globe className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {r.featuredOnSite
                                ? "On website ✓"
                                : "Feature on site"}
                            </span>
                          </button>
                        )}

                        {!isOpen && (
                          <button
                            type="button"
                            onClick={() => openReplyComposer(r)}
                            className={`h-[28px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              r.reply
                                ? "border border-[#d1d5db] bg-white text-[#111111] hover:bg-[#f9f9f9]"
                                : "bg-[#1d1f20] hover:bg-[#111111] text-white"
                            }`}
                          >
                            <span>{r.reply ? "Edit reply" : "Reply"}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteReview(r.id)}
                          aria-label={`Delete review by ${r.reviewer}`}
                          className="h-[28px] px-2 rounded-[5px] border border-[#e5e7eb] bg-white hover:bg-[#ffedea] hover:border-[#fca5a5] text-[#6b6b6b] hover:text-[#831c1e] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {r.reply && !isOpen && (
                      <div className="mt-3 pl-3.5 border-l-2 border-[#d1d5db] flex items-start gap-2">
                        <CornerDownRight
                          className="w-3.5 h-3.5 text-[#5f6368] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="text-[12px] text-[#5f6368] leading-relaxed">
                          <span className="font-medium text-[#111111]">
                            Smart Fone Doctor ({branchAddr})
                          </span>{" "}
                          · {r.reply.date}: {r.reply.text}
                        </div>
                      </div>
                    )}

                    {isOpen && (
                      <div className="mt-3 p-3.5 rounded-[6px] bg-[#f9fafb] border border-[#e8e8e8] flex flex-col gap-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[12px] font-medium text-[#111111] mr-1">
                              Response template:
                            </span>
                            {[
                              {
                                id: "seo-entity" as ReplyTone,
                                label: "Thank-you reply",
                              },
                              {
                                id: "manager-recovery" as ReplyTone,
                                label: "Manager Escalation ($20 credit)",
                              },
                              {
                                id: "warranty-check" as ReplyTone,
                                label: "90-Day Warranty Re-check",
                              },
                            ].map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleToneChange(r, preset.id)}
                                className={`h-[26px] px-2.5 rounded-[4px] text-[11px] font-medium cursor-pointer transition-colors ${
                                  replyTone === preset.id
                                    ? "bg-[#111111] text-white"
                                    : "bg-white border border-[#d1d5db] text-[#5f6368] hover:text-[#111111]"
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>

                          <span className="text-[11px] text-[#5f6368]">
                            Injects:{" "}
                            <strong className="text-[#111111]">
                              {branchAddr}
                            </strong>{" "}
                            +{" "}
                            <strong className="text-[#111111]">
                              {r.deviceService}
                            </strong>
                          </span>
                        </div>

                        <textarea
                          rows={3}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          aria-label={`Reply to ${r.reviewer}`}
                          className="w-full p-2.5 rounded-[6px] border border-[#d1d5db] bg-white text-[13px] text-[#111111] focus:outline-none focus:border-[#111111]"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[12px] text-[#5f6368]">
                            {canReplyInline
                              ? `Direct API publish to ${r.platform}`
                              : `Yelp requires posting in Yelp for Business portal`}
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setReplyingId(null)}
                              className="h-[28px] px-3 rounded-[5px] border border-[#d1d5db] bg-white text-[12px] font-medium text-[#5f6368] hover:text-[#111111] cursor-pointer"
                            >
                              Cancel
                            </button>

                            {canReplyInline ? (
                              <button
                                type="button"
                                onClick={() => publishReply(r.id)}
                                className="h-[28px] px-3 rounded-[5px] bg-[#1d1f20] hover:bg-[#111111] text-white text-[12px] font-medium cursor-pointer"
                              >
                                Publish reply
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard?.writeText(draft);
                                    setCopied(true);
                                  }}
                                  className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[12px] font-medium text-[#111111] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {copied ? (
                                    <Check className="w-3.5 h-3.5 text-[#15803d]" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{copied ? "Copied" : "Copy reply"}</span>
                                </button>
                                <a
                                  href={PLATFORM_URL[r.platform]}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="h-[28px] px-3 rounded-[5px] bg-[#1d1f20] text-white text-[12px] font-medium inline-flex items-center gap-1"
                                >
                                  <span>Open Yelp</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ===================================================================
          TAB 2: GET MORE REVIEWS (SMS CAMPAIGN & COUNTER QR STANDEE)
      =================================================================== */}
      {workspaceTab === "campaigns" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Left 2 Columns: Post-Repair SMS/Email Review Request Queue */}
          <section
            aria-label="Automated post-repair review requests"
            className="lg:col-span-2 bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111111]">
                  Completed repairs ready for review invite
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  Smart routing sends customers to the directory that needs reviews most at each branch
                </p>
              </div>

              <button
                type="button"
                onClick={handleSendAllSms}
                className="h-[30px] px-3 rounded-[6px] bg-[#1d1f20] hover:bg-[#111111] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Send all SMS invites (
                  {visibleSmsQueue.filter((i) => !i.sent).length})
                </span>
              </button>
            </div>

            <div className="divide-y divide-[#f2f2f2]">
              {visibleSmsQueue.map((item) => {
                const branchAddr = storeAddressFor(item.storeId);
                return (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f9f9f9]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-medium text-[#111111]">
                          {item.customer}
                        </span>
                        <span className="text-[12px] text-[#5f6368] tabular-nums">
                          {item.phone}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-[#f3f4f6] text-[#5f6368] text-[11px]">
                          {branchAddr}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#5f6368] mt-0.5">
                        {item.device} · Completed {item.completedAgo}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right hidden sm:block">
                        <span className="px-2 py-0.5 rounded-[4px] bg-[#f3f4f6] text-[#111111] text-[11px] font-medium">
                          Target: {item.recommendedPlatform}
                        </span>
                        <div className="text-[11px] text-[#5f6368] mt-0.5">
                          {item.reason}
                        </div>
                      </div>

                      <a
                        href={`sms:${item.phone.replace(/[^+\d]/g, "")}?&body=${encodeURIComponent(
                          `Hi ${item.customer.split(" ")[0]}, thank you for choosing SmartFoneDoctor (${branchAddr}) for your repair! Please share a quick review: https://smartfonedoctor.com/review/phl-0${item.storeId}?src=sms`
                        )}`}
                        className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white hover:bg-[#f9f9f9] text-[12px] font-medium text-[#111111] inline-flex items-center gap-1"
                      >
                        <span>Open SMS app ↗</span>
                      </a>

                      {item.sent ? (
                        <span className="h-[28px] px-2.5 rounded-[5px] bg-[#dcfae5] text-[#04250e] text-[12px] font-medium inline-flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>SMS Sent</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSendSms(item.id)}
                          className="h-[28px] px-3 rounded-[5px] bg-[#1d1f20] hover:bg-[#111111] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send SMS</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-4 py-3 bg-[#f9fafb] border-t border-[#eaeaea] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#15803d] shrink-0" />
                <div className="text-[12px]">
                  <span className="font-medium text-[#111111]">
                    Negative Feedback Recovery Shield
                  </span>{" "}
                  <span className="text-[#5f6368]">
                    — Alerts store manager immediately via SMS if a customer checks in with a 1★–3★ issue
                  </span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={shieldEnabled}
                onClick={() => setShieldEnabled(!shieldEnabled)}
                className={`h-[24px] px-2.5 rounded-[4px] text-[11px] font-medium cursor-pointer transition-colors shrink-0 ${
                  shieldEnabled
                    ? "bg-[#dcfae5] text-[#04250e]"
                    : "bg-[#f3f4f6] text-[#5f6368]"
                }`}
              >
                {shieldEnabled ? "Active ✓" : "Paused"}
              </button>
            </div>
          </section>

          {/* Right Column: Countertop QR Standee Generator */}
          <section
            aria-label="In-store QR review card"
            className="bg-white border border-[#e8e8e8] rounded-[8px] p-4 flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111111]">
                  Counter QR standee
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  {selectedStore.address}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-[4px] bg-[#f3f4f6] text-[#111111] text-[11px] font-mono">
                phl-0{selectedStore.id}
              </span>
            </div>

            <div className="p-4 rounded-[6px] bg-[#f9fafb] border border-[#e8e8e8] flex flex-col items-center text-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5f6368]">
                Smart Fone Doctor · {selectedStore.address}
              </span>
              <p className="text-[14px] font-semibold text-[#111111]">
                Review &amp; Follow for $5 Off
              </p>
              <div className="my-1 p-3 bg-white border border-[#e5e7eb] rounded-[8px]">
                <RealQrCodeSvg
                  value={`https://smartfonedoctor.com/review/phl-0${selectedStore.id}`}
                  size={136}
                />
              </div>
              <span className="text-[12px] text-[#5f6368]">
                Tracks{" "}
                <strong className="text-[#111111]">
                  Google, Apple Maps, Yelp, IG &amp; TikTok
                </strong>{" "}
                clicks for {selectedStore.address}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <Link
                href={`/review/phl-0${selectedStore.id}`}
                className="h-[32px] w-full rounded-[6px] bg-[#1d1f20] hover:bg-[#111111] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
              >
                <span>Open customer QR page ↗</span>
              </Link>

              <button
                type="button"
                onClick={() => {
                  const origin =
                    typeof window !== "undefined" && window.location.origin
                      ? window.location.origin
                      : "https://smartfonedoctor.com";
                  navigator.clipboard?.writeText(
                    `${origin}/review/phl-0${selectedStore.id}?src=counter`
                  );
                  setNoticeBanner(
                    `Copied tracked QR link for ${selectedStore.address}.`
                  );
                }}
                className="h-[32px] w-full rounded-[6px] border border-[#d1d5db] bg-white hover:bg-[#f9f9f9] text-[12px] font-medium text-[#111111] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy tracked link (/review/phl-0{selectedStore.id})</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================
          TAB 3: QR LINKS, PROMO CODES & CHANNEL ATTRIBUTION
      =================================================================== */}
      {workspaceTab === "qr-tracking" && (
        <div className="flex flex-col gap-5">
          {/* Funnel summary: scans → directory/social clicks → codes redeemed */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                label: "QR scans",
                value: qrSummary.totalScans,
                sub: `${qrSummary.counterQrScans} counter · ${qrSummary.smsLinkClicks} SMS`,
              },
              {
                label: "Review site clicks",
                value: qrSummary.directoryClicks,
                sub: `${qrSummary.directoryVerified} left a review`,
              },
              {
                label: "Social follows",
                value: qrSummary.socialVerified,
                sub: `from ${qrSummary.socialClicks} profile visits`,
              },
              {
                label: "Active promo codes",
                value: coupons.filter((c) => c.active).length,
                sub: `${coupons.reduce((acc, c) => acc + c.uses, 0)} redeemed all-time`,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="bg-white border border-[#e8e8e8] rounded-[8px] p-4 flex flex-col gap-1.5"
              >
                <span className="text-[12px] font-medium text-[#5f6368]">
                  {card.label}
                </span>
                <span className="text-[26px] font-semibold text-[#111111] tabular-nums leading-none">
                  {card.value}
                </span>
                <span className="text-[11px] text-[#5f6368]">{card.sub}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <section
              aria-label="Tracked links and standees"
              className="lg:col-span-6 bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[#111111]">
                    Tracked links
                  </h2>
                  <p className="text-[12px] text-[#5f6368]">
                    Counter stands, receipts, SMS and bio links
                  </p>
                </div>
                {!showLinkForm && (
                  <button
                    type="button"
                    onClick={() => setShowLinkForm(true)}
                    className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white hover:bg-[#f3f4f6] text-[#111111] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                    <span>New link</span>
                  </button>
                )}
              </div>

              {/* Inline Link Creation Form */}
              {showLinkForm && (
                <div className="p-4 bg-[#f9fafb] border-b border-[#e5e7eb] flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Label
                      </label>
                      <input
                        type="text"
                        value={newLinkLabel}
                        onChange={(e) => setNewLinkLabel(e.target.value)}
                        placeholder="e.g. Counter Standee – 33 S 52nd St"
                        className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Branch Slug
                      </label>
                      <input
                        type="text"
                        value={newLinkSlug}
                        onChange={(e) => setNewLinkSlug(e.target.value)}
                        placeholder={`phl-0${isAllStores ? 1 : selectedStoreId}`}
                        className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono bg-white focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Source Placement
                      </label>
                      <select
                        value={newLinkSource}
                        onChange={(e) =>
                          setNewLinkSource(e.target.value as TrackedLink["source"])
                        }
                        className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                      >
                        <option value="Counter QR">Counter Standee (QR)</option>
                        <option value="SMS">SMS Invite</option>
                        <option value="IG Bio">Instagram Bio</option>
                        <option value="TikTok Bio">TikTok Bio</option>
                        <option value="Receipt QR">Receipt Footer (QR)</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowLinkForm(false)}
                      className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] text-[#5f6368] hover:bg-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddLink}
                      className="h-[28px] px-3 rounded-[5px] bg-[#111111] text-white text-[12px] font-medium hover:bg-[#222222] cursor-pointer"
                    >
                      Save link
                    </button>
                  </div>
                </div>
              )}

              {/* Branch's primary standee QR */}
              <div className="p-4 border-b border-[#e5e7eb] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-1.5 bg-white border border-[#e5e7eb] rounded-[6px] shrink-0">
                    <RealQrCodeSvg
                      value={`https://smartfonedoctor.com/review/phl-0${selectedStore.id}`}
                      size={64}
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[13px] font-semibold text-[#111111] block truncate">
                      Counter standee · {selectedStore.address}
                    </span>
                    <span className="text-[11px] font-mono text-[#5f6368] block truncate mt-0.5">
                      smartfonedoctor.com/review/phl-0{selectedStore.id}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `https://smartfonedoctor.com/review/phl-0${selectedStore.id}`
                      );
                      setNoticeBanner(
                        `Copied standee link for ${selectedStore.address}`
                      );
                    }}
                    className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white hover:bg-[#f3f4f6] text-[12px] text-[#111111] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Copy className="w-3 h-3 text-[#5f6368]" />
                    <span>Copy link</span>
                  </button>
                </div>
              </div>

              {/* Tracked Links Table */}
              <div className="divide-y divide-[#f2f2f2]">
                {(isAllStores
                  ? links
                  : links.filter((l) => l.storeId === selectedStoreId)
                ).map((link) => {
                  const convRate =
                    link.scans > 0
                      ? Math.round((link.verified / link.scans) * 100)
                      : 0;
                  const trackedPath = buildTrackedLinkPath(link);
                  const isEditing = editingLinkId === link.id;

                  if (isEditing) {
                    return (
                      <div
                        key={link.id}
                        className="p-3.5 bg-[#f9fafb] flex flex-col gap-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Link Label
                            </label>
                            <input
                              type="text"
                              value={editLinkLabel}
                              onChange={(e) => setEditLinkLabel(e.target.value)}
                              className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Branch Slug (phl-01, phl-02, phl-03)
                            </label>
                            <input
                              type="text"
                              value={editLinkSlug}
                              onChange={(e) => setEditLinkSlug(e.target.value)}
                              className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono bg-white focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Source Placement
                            </label>
                            <select
                              value={editLinkSource}
                              onChange={(e) =>
                                setEditLinkSource(e.target.value as TrackedLink["source"])
                              }
                              className="w-full h-[30px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                            >
                              <option value="Counter QR">Counter Standee (QR)</option>
                              <option value="SMS">SMS Invite</option>
                              <option value="IG Bio">Instagram Bio</option>
                              <option value="TikTok Bio">TikTok Bio</option>
                              <option value="Receipt QR">Receipt Footer (QR)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Branch
                            </label>
                            <select
                              value={editLinkStoreId}
                              onChange={(e) => {
                                const sid = Number(e.target.value);
                                setEditLinkStoreId(sid);
                                if (/^phl-0[1-3]$/.test(editLinkSlug)) {
                                  setEditLinkSlug(`phl-0${sid}`);
                                }
                              }}
                              className="w-full h-[30px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                            >
                              {stores.map((st) => (
                                <option key={st.id} value={st.id}>
                                  {st.address}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingLinkId(null)}
                            className="h-[26px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[11px] text-[#5f6368] hover:text-[#111111] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEditLink}
                            className="h-[26px] px-3 rounded-[5px] bg-[#111111] text-white text-[11px] font-medium hover:bg-[#222222] cursor-pointer"
                          >
                            Save Link
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={link.id}
                      className="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#111111] truncate">
                            {link.label}
                          </span>
                          <span className="px-1.5 py-0.2 rounded-[4px] bg-[#f3f4f6] text-[#5f6368] text-[10px] font-medium shrink-0">
                            {link.source}
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-[#5f6368] block truncate">
                          {trackedPath}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 text-right">
                        <div className="mr-2 tabular-nums">
                          <span className="text-[12px] text-[#111111] block">
                            <span className="font-semibold">{link.scans}</span>{" "}
                            <span className="text-[#5f6368]">scans</span>
                          </span>
                          <span className="text-[11px] text-[#5f6368] block">
                            {link.verified} converted · {convRate}%
                          </span>
                        </div>
                        <button
                          type="button"
                          title="Copy tracked URL"
                          onClick={() => {
                            const fullUrl = buildTrackedLinkUrl(link);
                            navigator.clipboard?.writeText(fullUrl);
                            setNoticeBanner(`Copied tracked link: ${fullUrl}`);
                          }}
                          className="h-[26px] w-[26px] rounded-[4px] text-[#5f6368] hover:bg-[#f3f4f6] hover:text-[#111111] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Edit link"
                          onClick={() => openEditLink(link)}
                          className="h-[26px] w-[26px] rounded-[4px] text-[#5f6368] hover:bg-[#f3f4f6] hover:text-[#111111] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          title="Delete link"
                          onClick={() => {
                            deleteLink(link.id);
                            setNoticeBanner(`Deleted tracked link "${link.label}".`);
                          }}
                          className="h-[26px] w-[26px] rounded-[4px] text-[#5f6368] hover:bg-[#ffedea] hover:text-[#831c1e] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section
              aria-label="Coupon and discount code management"
              className="lg:col-span-6 bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14px] font-semibold text-[#111111]">
                    Promo codes
                  </h2>
                  <p className="text-[12px] text-[#5f6368]">
                    Rewards given in store after a follow or review
                  </p>
                </div>
                {!showCouponForm && (
                  <button
                    type="button"
                    onClick={() => setShowCouponForm(true)}
                    className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white hover:bg-[#f3f4f6] text-[#111111] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                    <span>New code</span>
                  </button>
                )}
              </div>

              {/* Inline Coupon Creation Form */}
              {showCouponForm && (
                <div className="p-4 bg-[#f9fafb] border-b border-[#e5e7eb] flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Promo Code
                      </label>
                      <input
                        type="text"
                        value={newCouponCode}
                        onChange={(e) => setNewCouponCode(e.target.value)}
                        placeholder="e.g. PHL1-VIP5"
                        className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono uppercase bg-white focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Discount Value
                      </label>
                      <select
                        value={newCouponDiscount}
                        onChange={(e) => setNewCouponDiscount(e.target.value)}
                        className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                      >
                        <option value="$5 Off">$5 Off Repair</option>
                        <option value="$10 Off">$10 Off Repair</option>
                        <option value="10% Off">10% Off Any Service</option>
                        <option value="Free Lens Wipe">Free Premium Screen Wipe</option>
                        <option value="Free Glass Protector">Free Tempered Glass</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Target Platform
                      </label>
                      <select
                        value={newCouponChannel}
                        onChange={(e) =>
                          setNewCouponChannel(
                            e.target.value as TrackingChannelId | "all"
                          )
                        }
                        className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                      >
                        <option value="all">Any channel</option>
                        {allChannelsOrdered.map((ch) => (
                          <option key={ch.id} value={ch.id}>
                            {channelDisplayName(ch)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5f6368] mb-1">
                        Expiration (Optional)
                      </label>
                      <input
                        type="date"
                        value={newCouponExpiry}
                        onChange={(e) => setNewCouponExpiry(e.target.value)}
                        className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCouponForm(false)}
                      className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] text-[#5f6368] hover:bg-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddCoupon}
                      className="h-[28px] px-3 rounded-[5px] bg-[#111111] text-white text-[12px] font-medium hover:bg-[#222222]"
                    >
                      Create code
                    </button>
                  </div>
                </div>
              )}

              {/* Coupon Table */}
              <div className="divide-y divide-[#f2f2f2]">
                {(isAllStores
                  ? coupons
                  : coupons.filter(
                      (c) => c.storeId === selectedStoreId || c.storeId === "all"
                    )
                ).map((item) => {
                  const todayIso = new Date().toISOString().slice(0, 10);
                  const isExpired = Boolean(item.expiresAt && item.expiresAt < todayIso);
                  const isEditing = editingCouponId === item.id;

                  if (isEditing) {
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 bg-[#f9fafb] flex flex-col gap-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Promo Code
                            </label>
                            <input
                              type="text"
                              value={editCouponCode}
                              onChange={(e) => setEditCouponCode(e.target.value)}
                              className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono uppercase bg-white focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Discount Value
                            </label>
                            <input
                              type="text"
                              value={editCouponDiscount}
                              onChange={(e) => setEditCouponDiscount(e.target.value)}
                              placeholder="e.g. $5 Off"
                              className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Target Platform
                            </label>
                            <select
                              value={editCouponChannel}
                              onChange={(e) =>
                                setEditCouponChannel(
                                  e.target.value as TrackingChannelId | "all"
                                )
                              }
                              className="w-full h-[30px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                            >
                              <option value="all">Any channel</option>
                              {allChannelsOrdered.map((ch) => (
                                <option key={ch.id} value={ch.id}>
                                  {channelDisplayName(ch)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                              Expiration (Optional)
                            </label>
                            <input
                              type="date"
                              value={editCouponExpiry}
                              onChange={(e) => setEditCouponExpiry(e.target.value)}
                              className="w-full h-[30px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                            />
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingCouponId(null)}
                            className="h-[26px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[11px] text-[#5f6368] hover:text-[#111111] cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEditCoupon}
                            className="h-[26px] px-3 rounded-[5px] bg-[#111111] text-white text-[11px] font-medium hover:bg-[#222222] cursor-pointer"
                          >
                            Save Code
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[13px] text-[#111111] tracking-tight">
                            {item.code}
                          </span>
                          <span className="text-[12px] text-[#111111]">
                            {item.discount}
                          </span>
                        </div>
                        <span className="text-[11px] text-[#5f6368] mt-0.5 block truncate">
                          {item.channelId === "all"
                            ? "Any channel"
                            : channelNameById(item.channelId)}
                          {isAllStores &&
                            ` · ${
                              item.storeId === "all"
                                ? "All branches"
                                : storeAddressFor(item.storeId as number)
                            }`}
                          {" · "}
                          {item.expiresAt
                            ? `${isExpired ? "Expired" : "Expires"} ${item.expiresAt}`
                            : "No expiry"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[12px] text-[#111111] tabular-nums mr-2">
                          <span className="font-semibold">{item.uses}</span>{" "}
                          <span className="text-[#5f6368]">used</span>
                        </span>

                        {isExpired ? (
                          <span className="w-[62px] text-center text-[11px] font-medium text-[#831c1e]">
                            Expired
                          </span>
                        ) : (
                          <button
                            type="button"
                            title={item.active ? "Pause this code" : "Resume this code"}
                            onClick={() => {
                              updateCoupon(item.id, { active: !item.active });
                              setNoticeBanner(
                                item.active
                                  ? `Paused promo code ${item.code}.`
                                  : `Resumed promo code ${item.code}.`
                              );
                            }}
                            className="w-[62px] h-[26px] rounded-[4px] text-[11px] font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#f3f4f6] cursor-pointer transition-colors"
                          >
                            <span
                              aria-hidden="true"
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.active ? "bg-[#15803d]" : "bg-[#9ca3af]"
                              }`}
                            />
                            <span className={item.active ? "text-[#15803d]" : "text-[#5f6368]"}>
                              {item.active ? "Active" : "Paused"}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          title="Edit promo code"
                          onClick={() => openEditCoupon(item)}
                          className="h-[26px] w-[26px] rounded-[4px] text-[#5f6368] hover:bg-[#f3f4f6] hover:text-[#111111] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          title="Delete promo code"
                          onClick={() => {
                            deleteCoupon(item.id);
                            setNoticeBanner(`Deleted promo code ${item.code}.`);
                          }}
                          className="h-[26px] w-[26px] rounded-[4px] text-[#5f6368] hover:bg-[#ffedea] hover:text-[#831c1e] inline-flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Where the standee sends customers, and how each destination converts */}
          <section
            aria-label="Channel destinations and conversion"
            className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center justify-between gap-3">
              <div>
              <h2 className="text-[14px] font-semibold text-[#111111]">
                Standee destinations
              </h2>
              <p className="text-[12px] text-[#5f6368]">
                Where customers land after scanning. Changes go live on the
                standee right away.
              </p>
              </div>
              {!showChannelForm && (
                <button
                  type="button"
                  onClick={() => setShowChannelForm(true)}
                  className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white hover:bg-[#f3f4f6] text-[#111111] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                  <span>New platform</span>
                </button>
              )}
            </div>

            {showChannelForm && (
              <div className="p-4 bg-[#f9fafb] border-b border-[#e5e7eb] flex flex-col gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <div>
                    <label htmlFor="new-channel-platform" className="block text-[11px] font-medium text-[#5f6368] mb-1">
                      Platform
                    </label>
                    <select
                      id="new-channel-platform"
                      value={newChannelPlatform}
                      onChange={(e) => pickNewChannelPlatform(e.target.value as ChannelPlatform)}
                      className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                    >
                      {PLATFORM_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {PLATFORM_PRESETS[p].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-channel-type" className="block text-[11px] font-medium text-[#5f6368] mb-1">
                      Shown under
                    </label>
                    <select
                      id="new-channel-type"
                      value={newChannelCategory}
                      onChange={(e) => setNewChannelCategory(e.target.value as ChannelCategory)}
                      className="w-full h-[32px] px-2 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111] cursor-pointer"
                    >
                      <option value="Review Directory">Leave a review</option>
                      <option value="Social Follow">Follow us (gets a reward)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="new-channel-label" className="block text-[11px] font-medium text-[#5f6368] mb-1">
                      Name
                    </label>
                    <input
                      id="new-channel-label"
                      type="text"
                      value={newChannelLabel}
                      onChange={(e) => setNewChannelLabel(e.target.value)}
                      placeholder="e.g. Thumbtack"
                      className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label htmlFor="new-channel-handle" className="block text-[11px] font-medium text-[#5f6368] mb-1">
                      Handle (optional)
                    </label>
                    <input
                      id="new-channel-handle"
                      type="text"
                      value={newChannelHandle}
                      onChange={(e) => setNewChannelHandle(e.target.value)}
                      placeholder="e.g. @smartfonedoctor"
                      className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-4">
                    <label htmlFor="new-channel-url" className="block text-[11px] font-medium text-[#5f6368] mb-1">
                      Link customers open
                    </label>
                    <input
                      id="new-channel-url"
                      type="url"
                      value={newChannelUrl}
                      onChange={(e) => setNewChannelUrl(e.target.value)}
                      placeholder="https://www.youtube.com/@smartfonedoctor"
                      className="w-full h-[32px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono bg-white focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#5f6368]">
                    Adds to{" "}
                    <strong className="text-[#111111]">
                      {isAllStores ? "all 3 branches" : selectedStore.address}
                    </strong>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={resetChannelForm}
                      className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[12px] text-[#5f6368] hover:text-[#111111] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleAddChannel}
                      disabled={savingChannel || !newChannelLabel.trim() || !newChannelUrl.trim()}
                      className="h-[28px] px-3 rounded-[5px] bg-[#111111] text-white text-[12px] font-medium hover:bg-[#222222] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {savingChannel ? "Adding…" : "Add platform"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Column headings */}
            <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_72px_88px_140px_136px] gap-4 px-4 py-2 bg-[#fafafa] border-b border-[#f2f2f2] text-[11px] font-medium text-[#5f6368]">
              <span>Channel</span>
              <span className="text-right">Clicks</span>
              <span className="text-right">Converted</span>
              <span>Rate</span>
              <span className="sr-only">Actions</span>
            </div>

            {[
              { title: "Review sites", verb: "reviewed", rows: qrSummary.directoryChannels },
              { title: "Social profiles", verb: "followed", rows: qrSummary.socialChannels },
            ].map((group) => (
              <div key={group.title}>
                <div className="px-4 pt-3 pb-1 text-[11px] font-medium text-[#5f6368]">
                  {group.title}
                </div>
                <div className="divide-y divide-[#f2f2f2]">
              {group.rows.length === 0 && (
                <div className="px-4 py-3 text-[12px] text-[#5f6368]">
                  Nothing here yet. Use “New platform” to add one.
                </div>
              )}
              {group.rows.map(
                (ch, idx) => {
                  const isEditing = editingChannelId === ch.id;
                  const name = channelDisplayName(ch);
                  const iconBtn =
                    "inline-flex h-[26px] w-[26px] rounded-[4px] items-center justify-center cursor-pointer transition-colors text-[#5f6368] hover:bg-[#f3f4f6] hover:text-[#111111] disabled:opacity-30 disabled:cursor-default disabled:hover:bg-transparent";

                  return (
                    <div key={ch.id}>
                      <div className="px-4 py-2.5 grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_72px_88px_140px_136px] items-center gap-x-4 gap-y-1 hover:bg-[#fafafa] transition-colors">
                        <div className={`flex items-center gap-3 min-w-0 ${ch.hidden ? "opacity-50" : ""}`}>
                          <ChannelBrandBadge channelId={ch.id} platform={ch.platform} />
                          <div className="min-w-0">
                            <span className="text-[13px] font-medium text-[#111111] flex items-center gap-1.5 min-w-0">
                              <span className="truncate">{ch.custom ? ch.label : name}</span>
                              {ch.hidden && (
                                <span className="shrink-0 px-1.5 rounded-[4px] bg-[#f3f4f6] text-[10px] font-medium text-[#5f6368]">
                                  Hidden
                                </span>
                              )}
                            </span>
                            {ch.destinationUrl ? (
                              <a
                                href={ch.destinationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={ch.destinationUrl}
                                className="text-[11px] text-[#5f6368] hover:text-[#111111] hover:underline inline-flex items-center gap-1 max-w-full"
                              >
                                <span className="truncate">{ch.handleOrTarget}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-[#5f6368] block truncate">
                                {ch.handleOrTarget}
                              </span>
                            )}
                          </div>
                        </div>

                        <span className="hidden sm:block text-right text-[12px] font-semibold text-[#111111] tabular-nums">
                          {ch.clicks}
                        </span>
                        <span className="hidden sm:block text-right text-[12px] text-[#111111] tabular-nums">
                          {ch.verifiedConversions}
                        </span>
                        <div className="hidden sm:flex items-center gap-2">
                          <div className="flex-1 h-[4px] rounded-full bg-[#f1f3f4] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#111111]"
                              style={{ width: `${ch.convRate}%` }}
                            />
                          </div>
                          <span className="w-8 text-right text-[11px] text-[#5f6368] tabular-nums">
                            {ch.convRate}%
                          </span>
                        </div>

                        <div className="flex items-center justify-end gap-0.5">
                          {confirmDeleteChannelId === ch.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteChannel({ id: ch.id, label: name })}
                                className="h-[26px] px-2 rounded-[4px] bg-[#831c1e] text-white text-[11px] font-medium cursor-pointer"
                              >
                                Remove
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteChannelId(null)}
                                className="h-[26px] px-2 rounded-[4px] text-[11px] text-[#5f6368] hover:bg-[#f3f4f6] cursor-pointer"
                              >
                                Keep
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                title="Move up"
                                aria-label={`Move ${name} up`}
                                disabled={idx === 0}
                                onClick={() => moveChannel(group.rows, idx, -1)}
                                className={iconBtn}
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Move down"
                                aria-label={`Move ${name} down`}
                                disabled={idx === group.rows.length - 1}
                                onClick={() => moveChannel(group.rows, idx, 1)}
                                className={iconBtn}
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title={ch.hidden ? "Show on standee" : "Hide from standee"}
                                aria-label={ch.hidden ? `Show ${name}` : `Hide ${name}`}
                                aria-pressed={Boolean(ch.hidden)}
                                onClick={() => toggleChannelHidden({ id: ch.id, hidden: ch.hidden, label: name })}
                                className={iconBtn}
                              >
                                {ch.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                title={isEditing ? "Close" : "Edit link"}
                                aria-label={isEditing ? `Close ${name} editor` : `Edit ${name} link`}
                                aria-expanded={isEditing}
                                onClick={() =>
                                  isEditing ? setEditingChannelId(null) : openEditChannel(ch)
                                }
                                className={`${iconBtn} ${isEditing ? "bg-[#f3f4f6] text-[#111111]" : ""}`}
                              >
                                {isEditing ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3 h-3" />}
                              </button>
                              {ch.custom && (
                                <button
                                  type="button"
                                  title="Remove platform"
                                  aria-label={`Remove ${name}`}
                                  onClick={() => setConfirmDeleteChannelId(ch.id)}
                                  className="inline-flex h-[26px] w-[26px] rounded-[4px] items-center justify-center cursor-pointer transition-colors text-[#5f6368] hover:bg-[#ffedea] hover:text-[#831c1e]"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {isEditing && (
                        <div className="px-4 pb-3.5 pt-1 bg-[#f9fafb] border-t border-[#f2f2f2] flex flex-col gap-2.5">
                          <div className={`grid grid-cols-1 gap-2.5 ${ch.custom ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                            {ch.custom && (
                              <div>
                                <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                                  Name
                                </label>
                                <input
                                  type="text"
                                  value={editChannelLabel}
                                  onChange={(e) => setEditChannelLabel(e.target.value)}
                                  className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                                />
                              </div>
                            )}
                            <div>
                              <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                                Display name or handle
                              </label>
                              <input
                                type="text"
                                value={editChannelHandle}
                                onChange={(e) => setEditChannelHandle(e.target.value)}
                                placeholder="e.g. @smartfonedoctor.philly"
                                className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                              />
                            </div>
                            <div>
                              <label className="block text-[10.5px] font-medium text-[#5f6368] mb-1">
                                Destination URL
                              </label>
                              <input
                                type="url"
                                value={editChannelUrl}
                                onChange={(e) => setEditChannelUrl(e.target.value)}
                                placeholder="https://..."
                                className="w-full h-[30px] px-2.5 rounded-[5px] border border-[#d1d5db] text-[12px] font-mono bg-white focus:outline-none focus:border-[#111111]"
                              />
                            </div>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] text-[#5f6368]">
                              Applies to:{" "}
                              <strong className="text-[#111111]">
                                {isAllStores
                                  ? "All 3 Philadelphia branches"
                                  : selectedStore.address}
                              </strong>
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingChannelId(null)}
                                className="h-[26px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[11px] text-[#5f6368] hover:text-[#111111] cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleSaveEditChannel}
                                className="h-[26px] px-3 rounded-[5px] bg-[#111111] text-white text-[11px] font-medium hover:bg-[#222222] cursor-pointer"
                              >
                                Save URL
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
              )}
                </div>
              </div>
            ))}
          </section>

          {/* Recent scan / click / redemption feed */}
          <section
            aria-label="Recent in-store activity feed"
            className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#111111]">
                  Recent activity
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  Last 10 scans, clicks and conversions
                </p>
              </div>
              <div className="flex items-center gap-2">
                {confirmResetStats ? (
                  <>
                    <span className="text-[11px] text-[#831c1e] font-medium">
                      Reset all counters to 0?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoStats(isAllStores ? undefined : selectedStoreId);
                        setConfirmResetStats(false);
                        setNoticeBanner(
                          `Reset QR & tracking counters to 0 for ${storeShortName}. Links, URLs & promo codes were kept.`
                        );
                      }}
                      className="h-[24px] px-2 rounded-[4px] bg-[#831c1e] text-white text-[11px] font-medium cursor-pointer"
                    >
                      Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetStats(false)}
                      className="h-[24px] px-2 rounded-[4px] border border-[#d1d5db] bg-white text-[11px] text-[#5f6368] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetStats(true)}
                    className="h-[26px] px-2 rounded-[5px] hover:bg-[#f3f4f6] text-[11px] text-[#5f6368] hover:text-[#111111] inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Reset counters</span>
                  </button>
                )}
              </div>
            </div>

            {qrSummary.scopedEvents.length === 0 ? (
              <div className="px-4 py-8 text-center text-[12px] text-[#5f6368]">
                No scans or channel clicks recorded yet for {storeShortName}. Scan your QR standee to see live activity here.
              </div>
            ) : (
              <div className="divide-y divide-[#f2f2f2]">
                {qrSummary.scopedEvents.slice(0, 10).map((ev) => (
                  <div
                    key={ev.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors text-[12px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ChannelBrandBadge
                        channelId={ev.channelId}
                        platform={allChannelsOrdered.find((c) => c.id === ev.channelId)?.platform}
                      />
                      <div className="min-w-0">
                        <span className="font-medium text-[#111111] block truncate">
                          {ev.channelLabel}
                        </span>
                        <span className="text-[11px] text-[#5f6368]">
                          {isAllStores ? `${storeAddressFor(ev.storeId)} · ` : ""}
                          {ev.source} · {ev.deviceOs}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`text-[11px] ${
                          ev.outcome.includes("Verified")
                            ? "text-[#15803d] font-medium"
                            : ev.outcome.includes("Shield")
                            ? "text-[#92400e] font-medium"
                            : "text-[#5f6368]"
                        }`}
                      >
                        {ev.outcome}
                      </span>
                      <span className="text-[11px] text-[#5f6368] tabular-nums">
                        {formatRelativeEventTime(ev.timestamp)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================
          TAB 4: SENTIMENT RADAR & COMPETITOR BENCHMARK (Visual Progress Bars)
      =================================================================== */}
      {workspaceTab === "sentiment" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          <section
            aria-label="Customer sentiment by operational topic"
            className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="px-4 py-3 border-b border-[#e5e7eb]">
                <h2 className="text-[15px] font-semibold text-[#111111]">
                  Customer sentiment by operational topic
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  Aggregated from customer feedback on Google, Yelp, and Facebook
                </p>
              </div>

              <div className="p-4 flex flex-col gap-3.5">
                {[
                  {
                    topic: "Staff friendliness & honesty",
                    mentions: "64 reviews",
                    pct: 96,
                    tone: "bg-[#15803d]",
                  },
                  {
                    topic: "OEM screen & HDMI repair quality",
                    mentions: "82 reviews",
                    pct: 94,
                    tone: "bg-[#15803d]",
                  },
                  {
                    topic: "Pricing transparency (vs Apple Store)",
                    mentions: "49 reviews",
                    pct: 91,
                    tone: "bg-[#15803d]",
                  },
                  {
                    topic: "Saturday afternoon wait times",
                    mentions: "14 reviews",
                    pct: 68,
                    tone: "bg-[#d97706]",
                  },
                  {
                    topic: "Street parking near Lancaster Ave",
                    mentions: "9 reviews",
                    pct: 62,
                    tone: "bg-[#d97706]",
                  },
                ].map((row) => (
                  <div key={row.topic} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[13px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-[#111111] truncate">
                          {row.topic}
                        </span>
                        <span className="px-1.5 py-0.2 rounded-[4px] bg-[#f3f4f6] text-[#5f6368] text-[11px] shrink-0">
                          {row.mentions}
                        </span>
                      </div>
                      <span className="text-[12px] font-medium text-[#111111] tabular-nums">
                        {row.pct}% positive
                      </span>
                    </div>
                    <div className="w-full h-[7px] rounded-full bg-[#f1f3f4] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.tone}`}
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#f9fafb] border-t border-[#eaeaea] text-[12px] text-[#5f6368]">
              Actionable insight: Adding an extra Saturday bench tech at{" "}
              <strong className="text-[#111111]">33 S 52nd St</strong> resolves
              80% of wait-time complaints.
            </div>
          </section>

          <section
            aria-label="Philadelphia competitor rating benchmark"
            className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="px-4 py-3 border-b border-[#e5e7eb]">
                <h2 className="text-[15px] font-semibold text-[#111111]">
                  Philadelphia Local Pack reputation benchmark
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  Aggregate rating &amp; review volume across West Philly and University City
                </p>
              </div>

              <div className="p-4 flex flex-col gap-3.5">
                {[
                  {
                    name: `Smart Fone Doctor (${storeShortName})`,
                    meta: "200 total reviews · +18/mo velocity",
                    rating: 4.8,
                    isSelf: true,
                  },
                  {
                    name: "iPhone Repair Philly — University City",
                    meta: "165 reviews · +9/mo velocity",
                    rating: 4.7,
                    isSelf: false,
                  },
                  {
                    name: "uBreakiFix by Asurion — Center City",
                    meta: "240 reviews · +11/mo velocity",
                    rating: 4.5,
                    isSelf: false,
                  },
                  {
                    name: "Mr Fix Cell Phone & Computer Repair",
                    meta: "94 reviews · +4/mo velocity",
                    rating: 4.4,
                    isSelf: false,
                  },
                  {
                    name: "Apple Store Walnut Street",
                    meta: "310 reviews · Long appointment wait complaints",
                    rating: 3.9,
                    isSelf: false,
                  },
                ].map((comp) => (
                  <div key={comp.name} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <div className="min-w-0">
                        <span
                          className={`truncate block ${
                            comp.isSelf
                              ? "font-semibold text-[#111111]"
                              : "font-normal text-[#111111]"
                          }`}
                        >
                          {comp.name}
                        </span>
                        <span className="text-[11px] text-[#5f6368]">
                          {comp.meta}
                        </span>
                      </div>
                      <span
                        className={`text-[13px] font-semibold tabular-nums shrink-0 ${
                          comp.isSelf ? "text-[#15803d]" : "text-[#111111]"
                        }`}
                      >
                        {comp.rating.toFixed(1)} ★
                      </span>
                    </div>
                    <div className="w-full h-[7px] rounded-full bg-[#f1f3f4] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          comp.isSelf ? "bg-[#111111]" : "bg-[#cbd5e1]"
                        }`}
                        style={{ width: `${(comp.rating / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-4 py-2.5 bg-[#f9fafb] border-t border-[#eaeaea] flex items-center justify-between text-[12px] text-[#5f6368]">
              <span>Highest rated walk-in repair brand in 19139 &amp; 19104</span>
              <span className="font-medium text-[#15803d]">#1 Rated</span>
            </div>
          </section>
        </div>
      )}

      {showAddReviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-review-title"
          className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#e5e7eb] rounded-[8px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex items-center justify-between">
              <h2 id="add-review-title" className="text-[15px] font-semibold text-[#111111]">
                Add customer review
              </h2>
              <button
                type="button"
                onClick={() => setShowAddReviewModal(false)}
                aria-label="Close dialog"
                className="p-1 rounded-[5px] text-[#6b6b6b] hover:text-[#111111] hover:bg-[#f2f2f2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateReview} className="p-5 flex flex-col gap-3 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-[#111111] mb-1">
                  Reviewer name
                </label>
                <input
                  type="text"
                  required
                  value={newReviewer}
                  onChange={(e) => setNewReviewer(e.target.value)}
                  placeholder="e.g. Jordan Taylor"
                  className="w-full h-[34px] px-3 rounded-[6px] border border-[#d1d5db] bg-white focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">
                    Device / service
                  </label>
                  <input
                    type="text"
                    value={newDeviceService}
                    onChange={(e) => setNewDeviceService(e.target.value)}
                    placeholder="iPhone 15 Screen"
                    className="w-full h-[34px] px-3 rounded-[6px] border border-[#d1d5db] bg-white focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">
                    Rating
                  </label>
                  <select
                    value={newRating}
                    onChange={(e) => setNewRating(Number(e.target.value))}
                    className="w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] bg-white cursor-pointer"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} ★</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">
                    Platform
                  </label>
                  <select
                    value={newPlatform}
                    onChange={(e) => setNewPlatform(e.target.value as Platform)}
                    className="w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] bg-white cursor-pointer"
                  >
                    <option value="Google">Google</option>
                    <option value="Yelp">Yelp</option>
                    <option value="Trustpilot">Trustpilot</option>
                    <option value="Facebook">Facebook</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#111111] mb-1">
                    Store location
                  </label>
                  <select
                    value={newStoreId}
                    onChange={(e) => setNewStoreId(Number(e.target.value))}
                    className="w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] bg-white cursor-pointer"
                  >
                    {stores.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name.replace("SmartFoneDoctor - ", "")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#111111] mb-1">
                  Review text
                </label>
                <textarea
                  rows={3}
                  required
                  value={newReviewText}
                  onChange={(e) => setNewReviewText(e.target.value)}
                  placeholder="Customer feedback..."
                  className="w-full p-2.5 rounded-[6px] border border-[#d1d5db] bg-white focus:outline-none focus:border-[#111111]"
                />
              </div>

              <label className="flex items-center gap-2 text-[12px] text-[#111111] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFeatured}
                  onChange={(e) => setNewFeatured(e.target.checked)}
                />
                <span>Feature on website</span>
              </label>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f2f2f2]">
                <button
                  type="button"
                  onClick={() => setShowAddReviewModal(false)}
                  className="h-[32px] px-3 rounded-[6px] border border-[#d1d5db] bg-white text-[12px] font-medium text-[#5f6368] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="h-[32px] px-3.5 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-[12px] font-medium cursor-pointer disabled:opacity-60"
                >
                  {savingReview ? "Saving…" : "Save review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
