"use client";

/**
 * 10 Architectural Hero Widgets crafted to SmartFoneDoctor's editorial design system
 * (#fcfcfc canvas, #1d1c1a warm charcoal, #f5f4f0 warm stone, #00807A teal).
 * Stripped cleanly for public rendering by scripts/gen-puck-render-config.ts.
 */
import React, { type ReactNode } from "react";
import { FieldTab } from "@puckeditor/core";
import { ArrowRight, CheckCircle2, Clock, Phone } from "lucide-react";
import { BuilderLink as Link } from "../host";
import { scopeCustomCss } from "../core/customCss";
import { buildVisibilityCss, sanitizeSectionId } from "@/puck/components/shared";
import { createColorField } from "@/puck/fields/ColorPickerField";
import { createImagePickerField } from "@/puck/fields/ImagePickerField";
import { createCustomCssField } from "@/puck/fields/CustomCssField";
import { createVisibilityField } from "@/puck/fields/VisibilityField";
import type { BlockVisibility } from "@/puck/types";
import {
  HeroBeforeAfterView,
  HeroDarkLabView,
  HeroDeviceFinderView,
  HeroLocalAuthorityView,
  HeroSliderView,
  type DeviceFinderTab,
  type HeroSlideItem,
  type LabSpecTab,
  type LocalBranchItem,
} from "./heroViews";

type Common = { customCss?: string; visibility?: BlockVisibility; locked?: boolean };

export type HeroComponents = {
  HeroSliderBlock: Common & {
    slides: HeroSlideItem[];
    autoplay: boolean;
    intervalSeconds: number;
    accentColor: string;
  };
  HeroEditorialSplitBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    secondaryCtaText: string;
    secondaryCtaLink: string;
    image: string;
    imageCaption: string;
    stat1: string;
    stat2: string;
    stat3: string;
    accentColor: string;
  };
  HeroBentoStageBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    image: string;
    metric1Value: string;
    metric1Label: string;
    metric2Value: string;
    metric2Label: string;
    accentColor: string;
  };
  HeroDeviceFinderBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    tabs: DeviceFinderTab[];
    accentColor: string;
  };
  HeroBeforeAfterBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    beforeImage: string;
    afterImage: string;
    beforeLabel: string;
    afterLabel: string;
    accentColor: string;
  };
  HeroCenteredMinimalBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    secondaryCtaText: string;
    secondaryCtaLink: string;
    image: string;
    accentColor: string;
  };
  HeroDarkLabSpotlightBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    image: string;
    specs: LabSpecTab[];
    accentColor: string;
  };
  HeroPricingCardBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    cardHeading: string;
    prices: { service: string; turnaround: string; price: string; link: string }[];
    accentColor: string;
  };
  HeroGlassOverlayBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    phone: string;
    hours: string;
    image: string;
    accentColor: string;
  };
  HeroLocalAuthorityBlock: Common & {
    eyebrow: string;
    heading: string;
    subheading: string;
    ctaText: string;
    ctaLink: string;
    branches: LocalBranchItem[];
    accentColor: string;
  };
};

const LOCK = {
  type: "radio" as const,
  label: "Lock (prevent delete/drag)",
  options: [
    { label: "Unlocked", value: false },
    { label: "Locked", value: true },
  ],
};

const ADV_FIELDS = {
  locked: LOCK,
  visibility: createVisibilityField(),
  customCss: createCustomCssField(),
};

const lockPerm = (data: { props: { locked?: boolean } }, { permissions }: { permissions: Partial<Record<string, boolean>> }) =>
  data.props.locked ? { ...permissions, delete: false, drag: false } : permissions;

function tabs3(content: ReactNode, style: ReactNode, f: Record<string, ReactNode>) {
  return (
    <>
      <FieldTab label="Content">{content}</FieldTab>
      {style ? <FieldTab label="Style">{style}</FieldTab> : null}
      <FieldTab label="Advanced">
        {f.locked}
        {f.visibility}
        {f.customCss}
      </FieldTab>
    </>
  );
}

function HeroShell({
  id,
  prefix,
  customCss,
  visibility,
  children,
}: Common & { id?: string; prefix: string; children: ReactNode }) {
  const safeId = sanitizeSectionId(id, prefix);
  const scopedCss = customCss ? scopeCustomCss(customCss, safeId) : "";
  const visCss = buildVisibilityCss(safeId, visibility);
  return (
    <section
      id={`sfd-section-${safeId}`}
      className="w-full bg-[#fcfcfc] pt-3 sm:pt-4 pb-8 sm:pb-10 px-3 sm:px-6"
    >
      {scopedCss && <style dangerouslySetInnerHTML={{ __html: scopedCss }} />}
      {visCss && <style dangerouslySetInnerHTML={{ __html: visCss }} />}
      {children}
    </section>
  );
}

export const HERO_WIDGET_NAMES: (keyof HeroComponents)[] = [
  "HeroSliderBlock",
  "HeroEditorialSplitBlock",
  "HeroBentoStageBlock",
  "HeroDeviceFinderBlock",
  "HeroBeforeAfterBlock",
  "HeroCenteredMinimalBlock",
  "HeroDarkLabSpotlightBlock",
  "HeroPricingCardBlock",
  "HeroGlassOverlayBlock",
  "HeroLocalAuthorityBlock",
];

export const heroWidgets = {
  // 1. CINEMATIC AUTO-PROGRESS HERO SLIDER
  HeroSliderBlock: {
    label: "1. Hero: Cinematic Slider ★",
    defaultProps: {
      autoplay: true,
      intervalSeconds: 6,
      accentColor: "#00807A",
      slides: [
        {
          eyebrow: "iPhone & Samsung OLED Lab",
          heading: "Cracked screen fixed in 30 minutes while you wait.",
          subheading:
            "OEM-grade OLED displays with TrueTone calibration, fresh water-resistant seals, and a 90-day written warranty across Philadelphia.",
          ctaText: "Schedule Same-Day Repair",
          ctaLink: "/schedule-repair",
          secondaryCtaText: "View Phone Prices",
          secondaryCtaLink: "/repairs/smartphone",
          statValue: "30 Mins",
          statLabel: "Average Walk-In Turnaround",
          image:
            "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=1600&q=85",
          imageAlt: "SmartFoneDoctor Philadelphia smartphone repair bench",
        },
        {
          eyebrow: "PS5 & Console Micro-Soldering",
          heading: "No signal on your PS5? Precision HDMI 2.1 port repair.",
          subheading:
            "In-house microscope SMD soldering at 33 S 52nd St—retimer IC diagnostics, liquid metal service, and same-day console turnaround.",
          ctaText: "Book Console Repair",
          ctaLink: "/repairs/console/playstation-5/hdmi-port-replacement",
          secondaryCtaText: "All Console Services",
          secondaryCtaLink: "/repairs/console",
          statValue: "4K 120Hz",
          statLabel: "Bench Tested HDMI Output",
          image:
            "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?auto=format&fit=crop&w=1600&q=85",
          imageAlt: "PlayStation 5 HDMI port repair service in Philadelphia",
        },
        {
          eyebrow: "MacBook & Logic Board Recovery",
          heading: "MacBook screen, battery, and liquid damage specialists.",
          subheading:
            "Ultrasonic board cleaning, Retina display swaps, and zero-data-loss diagnostics minutes from UPenn and Drexel.",
          ctaText: "Start Free Diagnostic",
          ctaLink: "/repairs/computer",
          secondaryCtaText: "Find Nearest Store",
          secondaryCtaLink: "/locations/i/book-repair",
          statValue: "90 Days",
          statLabel: "Parts & Labor Warranty",
          image:
            "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1600&q=85",
          imageAlt: "MacBook hardware repair lab in University City Philadelphia",
        },
      ],
      locked: false,
      customCss: "",
    },
    fields: {
      slides: {
        type: "array" as const,
        label: "Hero Slides",
        getItemSummary: (s: HeroSlideItem) => s.eyebrow || s.heading || "Slide",
        arrayFields: {
          eyebrow: { type: "text" as const, label: "Eyebrow / Tab Label" },
          heading: { type: "text" as const, label: "Headline" },
          subheading: { type: "textarea" as const, label: "Subtitle" },
          ctaText: { type: "text" as const, label: "Primary CTA Text" },
          ctaLink: { type: "text" as const, label: "Primary CTA Link" },
          secondaryCtaText: { type: "text" as const, label: "Secondary CTA Text" },
          secondaryCtaLink: { type: "text" as const, label: "Secondary CTA Link" },
          statValue: { type: "text" as const, label: "Stat Highlight (e.g. 30 Mins)" },
          statLabel: { type: "text" as const, label: "Stat Caption" },
          image: createImagePickerField("Slide Background Photo"),
          imageAlt: { type: "text" as const, label: "Image Alt Text" },
        },
      },
      autoplay: {
        type: "radio" as const,
        label: "Autoplay Slides",
        options: [
          { label: "On", value: true },
          { label: "Off", value: false },
        ],
      },
      intervalSeconds: { type: "number" as const, label: "Slide Duration (Seconds)", min: 3, max: 15 },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.slides}
        </>,
        <>
          {f.autoplay}
          {f.intervalSeconds}
          {f.accentColor}
        </>,
        f
      ),
    render: ({ id, slides, autoplay, intervalSeconds, accentColor, customCss, visibility }: HeroComponents["HeroSliderBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-slider" customCss={customCss} visibility={visibility}>
        <HeroSliderView
          slides={slides || []}
          autoplay={autoplay !== false}
          intervalSeconds={intervalSeconds || 6}
          accentColor={accentColor || "#00807A"}
        />
      </HeroShell>
    ),
  },

  // 2. EDITORIAL SPLIT SHOWCASE
  HeroEditorialSplitBlock: {
    label: "2. Hero: Editorial Split",
    defaultProps: {
      eyebrow: "Philadelphia Walk-In Repair Lab",
      heading: "Precision device repair without the Apple Store wait.",
      subheading:
        "Walk into our 33 S 52nd St or Lancaster Ave shops for free bench diagnostics, OEM-grade parts, and same-day turnaround.",
      ctaText: "Schedule Repair",
      ctaLink: "/schedule-repair",
      secondaryCtaText: "Check Repair Status",
      secondaryCtaLink: "/repair-status",
      image:
        "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1200&q=85",
      imageCaption: "ESD-Safe Bench · 33 S 52nd St, West Philadelphia",
      stat1: "30 Min Avg",
      stat2: "90-Day Warranty",
      stat3: "3 Philly Stores",
      accentColor: "#00807A",
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "Primary Button" },
      ctaLink: { type: "text" as const, label: "Primary Link" },
      secondaryCtaText: { type: "text" as const, label: "Secondary Button" },
      secondaryCtaLink: { type: "text" as const, label: "Secondary Link" },
      image: createImagePickerField("Right Showcase Photo"),
      imageCaption: { type: "text" as const, label: "Photo Caption" },
      stat1: { type: "text" as const, label: "Proof Stat 1" },
      stat2: { type: "text" as const, label: "Proof Stat 2" },
      stat3: { type: "text" as const, label: "Proof Stat 3" },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.secondaryCtaText}
          {f.secondaryCtaLink}
          {f.image}
          {f.imageCaption}
          {f.stat1}
          {f.stat2}
          {f.stat3}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      secondaryCtaText,
      secondaryCtaLink,
      image,
      imageCaption,
      stat1,
      stat2,
      stat3,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroEditorialSplitBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-split" customCss={customCss} visibility={visibility}>
        <div className="max-w-[1265px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center py-4 sm:py-6">
          <div className="lg:col-span-7 space-y-5">
            {eyebrow && (
              <span
                className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: accentColor || "#00807A" }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: accentColor || "#00807A" }} />
                <span>{eyebrow}</span>
              </span>
            )}
            <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-[-0.025em] leading-[1.08] text-[#1d1c1a] text-balance">
              {heading}
            </h1>
            {subheading && (
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                {subheading}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {ctaText && (
                <Link
                  href={ctaLink || "/schedule-repair"}
                  style={{ backgroundColor: accentColor || "#00807A" }}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {secondaryCtaText && (
                <Link
                  href={secondaryCtaLink || "/repair-status"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#1d1c1a] text-[#1d1c1a] hover:bg-[#1d1c1a] hover:text-white text-sm font-semibold transition"
                >
                  <span>{secondaryCtaText}</span>
                </Link>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-5 pt-4 border-t border-[#e5e5e3] text-xs font-semibold text-[#1d1c1a]">
              {[stat1, stat2, stat3].filter(Boolean).map((st) => (
                <span key={st} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" style={{ color: accentColor || "#00807A" }} />
                  <span>{st}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-[28px] overflow-hidden border border-[#e5e5e3] bg-[#1d1c1a] aspect-[4/4.4] shadow-md">
              {image && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={image} alt={heading} className="w-full h-full object-cover" />
              )}
              {imageCaption && (
                <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[#1d1c1a]/85 backdrop-blur-md border border-white/15 px-4 py-3 text-xs text-white font-medium">
                  {imageCaption}
                </div>
              )}
            </div>
          </div>
        </div>
      </HeroShell>
    ),
  },

  // 3. ASYMMETRIC BENTO STAGE HERO
  HeroBentoStageBlock: {
    label: "3. Hero: Asymmetric Bento",
    defaultProps: {
      eyebrow: "West Philly & University City",
      heading: "Same-day phone, MacBook & PS5 repairs done right.",
      subheading:
        "Walk-in diagnostics in 10 minutes, zero data loss, and OEM-spec replacement parts backed by our 90-day written guarantee.",
      ctaText: "Book Express Slot",
      ctaLink: "/schedule-repair",
      image:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=1200&q=85",
      metric1Value: "25–45m",
      metric1Label: "Screen & Battery Bench",
      metric2Value: "90 Days",
      metric2Label: "Parts & Labor Warranty",
      accentColor: "#00807A",
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      image: createImagePickerField("Top-Right Bento Photo"),
      metric1Value: { type: "text" as const, label: "Metric 1 Value" },
      metric1Label: { type: "text" as const, label: "Metric 1 Label" },
      metric2Value: { type: "text" as const, label: "Metric 2 Value" },
      metric2Label: { type: "text" as const, label: "Metric 2 Label" },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.image}
          {f.metric1Value}
          {f.metric1Label}
          {f.metric2Value}
          {f.metric2Label}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      image,
      metric1Value,
      metric1Label,
      metric2Value,
      metric2Label,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroBentoStageBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-bento" customCss={customCss} visibility={visibility}>
        <div className="max-w-[1265px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-3xl sm:rounded-[32px] bg-[#1d1c1a] text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between min-h-[420px] border border-black/15">
            <div>
              {eyebrow && (
                <span className="inline-block px-3.5 py-1 rounded-full bg-white/12 border border-white/10 text-xs font-medium text-neutral-200 mb-5">
                  {eyebrow}
                </span>
              )}
              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.025em] leading-[1.1] mb-4 text-balance">
                {heading}
              </h1>
              {subheading && (
                <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-lg mb-8">
                  {subheading}
                </p>
              )}
            </div>
            <div>
              <Link
                href={ctaLink || "/schedule-repair"}
                style={{ backgroundColor: accentColor || "#00807A" }}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
              >
                <span>{ctaText || "Book Express Slot"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-rows-12 gap-5">
            <div className="row-span-7 relative rounded-3xl overflow-hidden bg-[#1d1c1a] min-h-[220px] border border-[#e5e5e3]">
              {image && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={image} alt={heading} className="w-full h-full object-cover" />
              )}
            </div>
            <div className="row-span-5 grid grid-cols-2 gap-5">
              <div className="rounded-3xl bg-[#f5f4f0] border border-[#e5e5e3] p-5 flex flex-col justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  Turnaround
                </span>
                <div>
                  <div className="text-2xl sm:text-3xl font-bold text-[#1d1c1a] tabular-nums">
                    {metric1Value}
                  </div>
                  <div className="text-xs text-neutral-600 mt-0.5">{metric1Label}</div>
                </div>
              </div>
              <div
                style={{ backgroundColor: accentColor || "#00807A" }}
                className="rounded-3xl text-white p-5 flex flex-col justify-between"
              >
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                  Guarantee
                </span>
                <div>
                  <div className="text-2xl sm:text-3xl font-bold tabular-nums">
                    {metric2Value}
                  </div>
                  <div className="text-xs text-white/90 mt-0.5">{metric2Label}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </HeroShell>
    ),
  },

  // 4. INTERACTIVE DEVICE QUICK-FINDER HERO
  HeroDeviceFinderBlock: {
    label: "4. Hero: Device Quick-Finder",
    defaultProps: {
      eyebrow: "Instant Philadelphia Repair Estimates",
      heading: "Pick your device. See price & turnaround in seconds.",
      subheading:
        "No guesswork or hidden diagnostic fees. Walk into 33 S 52nd St or Lancaster Ave anytime Mon–Sat 10 AM – 7 PM.",
      accentColor: "#00807A",
      tabs: [
        {
          name: "iPhone",
          priceFrom: "From $69",
          turnaround: "25–35 Mins",
          fixes: "OLED Screen, Battery Swap, Back Glass, Charging Port",
          ctaLink: "/repairs/smartphone/iphone-16-pro/screen-repair",
        },
        {
          name: "Samsung",
          priceFrom: "From $79",
          turnaround: "30–45 Mins",
          fixes: "AMOLED Display, USB-C Port, Battery, Water Damage",
          ctaLink: "/repairs/smartphone/galaxy-s25/screen-repair",
        },
        {
          name: "PS5 / Console",
          priceFrom: "From $139",
          turnaround: "Same Day",
          fixes: "HDMI 2.1 Port, Retimer IC, Overheating, Power Supply",
          ctaLink: "/repairs/console/playstation-5/hdmi-port-replacement",
        },
        {
          name: "MacBook",
          priceFrom: "From $119",
          turnaround: "Same Day",
          fixes: "Retina Display, Battery, Liquid Spill Clean, Keyboard",
          ctaLink: "/repairs/computer",
        },
        {
          name: "iPad",
          priceFrom: "From $89",
          turnaround: "Same Day",
          fixes: "Cracked Glass, LCD Digitizer, Charging Port, Battery",
          ctaLink: "/repairs/tablet",
        },
      ],
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      tabs: {
        type: "array" as const,
        label: "Device Tabs",
        getItemSummary: (t: DeviceFinderTab) => `${t.name || "Device"} (${t.priceFrom || ""})`,
        arrayFields: {
          name: { type: "text" as const, label: "Device Name" },
          priceFrom: { type: "text" as const, label: "Starting Price" },
          turnaround: { type: "text" as const, label: "Turnaround" },
          fixes: { type: "text" as const, label: "Common Fixes (comma-separated)" },
          ctaLink: { type: "text" as const, label: "Booking / Service URL" },
        },
      },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.tabs}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({ id, eyebrow, heading, subheading, tabs, accentColor, customCss, visibility }: HeroComponents["HeroDeviceFinderBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-finder" customCss={customCss} visibility={visibility}>
        <HeroDeviceFinderView
          eyebrow={eyebrow}
          heading={heading}
          subheading={subheading}
          tabs={tabs || []}
          accentColor={accentColor || "#00807A"}
        />
      </HeroShell>
    ),
  },

  // 5. INTERACTIVE BEFORE / AFTER REVEAL HERO
  HeroBeforeAfterBlock: {
    label: "5. Hero: Before/After Reveal",
    defaultProps: {
      eyebrow: "OEM Display Calibration Proof",
      heading: "See the difference genuine-grade glass restoration makes.",
      subheading:
        "Original TrueTone calibration, factory-grade perimeter adhesive, and spotless OLED clarity—finished in under 35 minutes in Philadelphia.",
      ctaText: "Book Screen Repair",
      ctaLink: "/schedule-repair",
      beforeImage:
        "https://images.unsplash.com/photo-1605236453806-6ff36851218e?auto=format&fit=crop&w=1000&q=80",
      afterImage:
        "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?auto=format&fit=crop&w=1000&q=80",
      beforeLabel: "Shattered Glass",
      afterLabel: "OEM Calibrated",
      accentColor: "#00807A",
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      beforeImage: createImagePickerField("Before Photo"),
      afterImage: createImagePickerField("After Photo"),
      beforeLabel: { type: "text" as const, label: "Before Chip Label" },
      afterLabel: { type: "text" as const, label: "After Chip Label" },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.beforeImage}
          {f.afterImage}
          {f.beforeLabel}
          {f.afterLabel}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      beforeImage,
      afterImage,
      beforeLabel,
      afterLabel,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroBeforeAfterBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-before-after" customCss={customCss} visibility={visibility}>
        <HeroBeforeAfterView
          eyebrow={eyebrow}
          heading={heading}
          subheading={subheading}
          ctaText={ctaText}
          ctaLink={ctaLink}
          beforeImage={beforeImage}
          afterImage={afterImage}
          beforeLabel={beforeLabel}
          afterLabel={afterLabel}
          accentColor={accentColor || "#00807A"}
        />
      </HeroShell>
    ),
  },

  // 6. APPLE-MINIMAL CENTERED EDITORIAL HERO
  HeroCenteredMinimalBlock: {
    label: "6. Hero: Minimal Editorial",
    defaultProps: {
      eyebrow: "SmartFoneDoctor · Philadelphia",
      heading: "Certified hardware repairs, built around your schedule.",
      subheading:
        "Transparent pricing, free bench diagnostics, and a 90-day warranty on every smartphone, tablet, laptop, and console repair.",
      ctaText: "Schedule Your Repair",
      ctaLink: "/schedule-repair",
      secondaryCtaText: "Browse All Services",
      secondaryCtaLink: "/repairs",
      image:
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1600&q=85",
      accentColor: "#00807A",
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "Primary Button" },
      ctaLink: { type: "text" as const, label: "Primary Link" },
      secondaryCtaText: { type: "text" as const, label: "Secondary Button" },
      secondaryCtaLink: { type: "text" as const, label: "Secondary Link" },
      image: createImagePickerField("Wide Showcase Banner Photo"),
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.secondaryCtaText}
          {f.secondaryCtaLink}
          {f.image}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      secondaryCtaText,
      secondaryCtaLink,
      image,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroCenteredMinimalBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-minimal" customCss={customCss} visibility={visibility}>
        <div className="max-w-[1265px] mx-auto text-center pt-6 sm:pt-10 space-y-6">
          <div className="max-w-3xl mx-auto space-y-4">
            {eyebrow && (
              <span className="inline-block px-3.5 py-1 rounded-full bg-white border border-[#e5e5e3] text-xs font-semibold text-neutral-700">
                {eyebrow}
              </span>
            )}
            <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.07] text-[#1d1c1a] text-balance">
              {heading}
            </h1>
            {subheading && (
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl mx-auto">
                {subheading}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {ctaText && (
                <Link
                  href={ctaLink || "/schedule-repair"}
                  style={{ backgroundColor: accentColor || "#00807A" }}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
                >
                  <span>{ctaText}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {secondaryCtaText && (
                <Link
                  href={secondaryCtaLink || "/repairs"}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#e5e5e3] bg-white hover:border-[#1d1c1a] text-[#1d1c1a] text-sm font-semibold transition"
                >
                  <span>{secondaryCtaText}</span>
                </Link>
              )}
            </div>
          </div>

          {image && (
            <div className="rounded-3xl sm:rounded-[32px] overflow-hidden border border-[#e5e5e3] aspect-[21/9] max-h-[420px] w-full bg-[#1d1c1a] shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} alt={heading} className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </HeroShell>
    ),
  },

  // 7. DARK HARDWARE-LAB SPOTLIGHT HERO
  HeroDarkLabSpotlightBlock: {
    label: "7. Hero: Dark Lab Spotlight",
    defaultProps: {
      eyebrow: "01 — ESD-SAFE MICRO-SOLDERING LAB",
      heading: "Component-level repairs other shops turn away.",
      subheading:
        "From PS5 HDMI 2.1 ports and iPhone charging ICs to ultrasonic liquid recovery, all board work happens in-house in West Philadelphia.",
      ctaText: "Book Bench Diagnostic",
      ctaLink: "/schedule-repair",
      image:
        "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1000&q=85",
      accentColor: "#00807A",
      specs: [
        {
          label: "Micro-Soldering",
          headline: "4K Stereo Microscope SMD Bench",
          detail: "HDMI ports, Tristar/Hydra charging ICs, FPC connectors, and trace reconstruction in-house.",
        },
        {
          label: "OEM Displays",
          headline: "TrueTone & Original IC Transfers",
          detail: "Calibrated OLED assemblies with fresh water-resistant frame seals and zero ghost touch.",
        },
        {
          label: "Zero Data Wipe",
          headline: "Hardware-Only Non-Destructive Flow",
          detail: "We repair boards and modules directly without factory-resetting your personal storage.",
        },
      ],
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Technical Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      image: createImagePickerField("Lab Photo"),
      specs: {
        type: "array" as const,
        label: "Interactive Spec Tabs",
        getItemSummary: (s: LabSpecTab) => s.label || "Spec",
        arrayFields: {
          label: { type: "text" as const, label: "Tab Label" },
          headline: { type: "text" as const, label: "Spec Title" },
          detail: { type: "textarea" as const, label: "Spec Description" },
        },
      },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.image}
          {f.specs}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      image,
      specs,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroDarkLabSpotlightBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-dark-lab" customCss={customCss} visibility={visibility}>
        <HeroDarkLabView
          eyebrow={eyebrow}
          heading={heading}
          subheading={subheading}
          ctaText={ctaText}
          ctaLink={ctaLink}
          image={image}
          specs={specs || []}
          accentColor={accentColor || "#00807A"}
        />
      </HeroShell>
    ),
  },

  // 8. INSTANT BENCH PRICING HERO
  HeroPricingCardBlock: {
    label: "8. Hero: Instant Pricing Card",
    defaultProps: {
      eyebrow: "Upfront Philadelphia Bench Rates",
      heading: "Transparent repair pricing before we touch a screw.",
      subheading:
        "Every walk-in includes a free 10-minute bench inspection, fixed quote, and 90-day written parts and labor coverage.",
      ctaText: "Get Custom Estimate",
      ctaLink: "/schedule-repair",
      cardHeading: "Popular Walk-In Rates",
      accentColor: "#00807A",
      prices: [
        { service: "iPhone Screen Replacement", turnaround: "30 Mins", price: "From $89", link: "/repairs/smartphone/iphone-16-pro/screen-repair" },
        { service: "Smartphone Battery Swap", turnaround: "25 Mins", price: "From $59", link: "/repairs/smartphone/iphone-16-pro/battery-replacement" },
        { service: "PS5 HDMI 2.1 Port Repair", turnaround: "Same Day", price: "From $139", link: "/repairs/console/playstation-5/hdmi-port-replacement" },
        { service: "USB-C / Lightning Charging Port", turnaround: "45 Mins", price: "From $69", link: "/repairs/smartphone/iphone-16-pro/charging-port-repair" },
      ],
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      cardHeading: { type: "text" as const, label: "Price Card Title" },
      prices: {
        type: "array" as const,
        label: "Price Rows",
        getItemSummary: (p: { service?: string; price?: string }) => `${p.service || "Row"} (${p.price || ""})`,
        arrayFields: {
          service: { type: "text" as const, label: "Service" },
          turnaround: { type: "text" as const, label: "Turnaround" },
          price: { type: "text" as const, label: "Price" },
          link: { type: "text" as const, label: "Service URL" },
        },
      },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.cardHeading}
          {f.prices}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      cardHeading,
      prices,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroPricingCardBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-pricing" customCss={customCss} visibility={visibility}>
        <div className="max-w-[1265px] mx-auto rounded-3xl sm:rounded-[32px] bg-[#f5f4f0] border border-[#e5e5e3] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-5">
            {eyebrow && (
              <span
                className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: accentColor || "#00807A" }}
              >
                {eyebrow}
              </span>
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.025em] leading-[1.12] text-[#1d1c1a] text-balance">
              {heading}
            </h1>
            {subheading && (
              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-lg">
                {subheading}
              </p>
            )}
            <div className="pt-1">
              <Link
                href={ctaLink || "/schedule-repair"}
                style={{ backgroundColor: accentColor || "#00807A" }}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
              >
                <span>{ctaText || "Get Custom Estimate"}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-white border border-[#e5e5e3] p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-neutral-100">
                <span className="text-sm font-bold text-[#1d1c1a]">{cardHeading}</span>
                <span className="text-[11px] font-semibold text-[#00807A]">Free Diagnostics</span>
              </div>
              <div className="divide-y divide-neutral-100">
                {(prices || []).map((row, i) => (
                  <Link
                    key={i}
                    href={row.link || "/schedule-repair"}
                    className="py-3 flex items-center justify-between gap-3 group hover:bg-[#fcfcfc] -mx-2 px-2 rounded-lg transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1d1c1a] group-hover:text-[#00807A] transition-colors truncate">
                        {row.service}
                      </div>
                      <div className="text-[11px] text-neutral-500 inline-flex items-center gap-1 mt-0.5">
                        <Clock className="w-3 h-3" />
                        <span>{row.turnaround}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#1d1c1a] tabular-nums">
                        {row.price}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#00807A] group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </HeroShell>
    ),
  },

  // 9. FULL-BLEED PHOTO + FLOATING FROSTED GLASS CARD
  HeroGlassOverlayBlock: {
    label: "9. Hero: Glass Photo Overlay",
    defaultProps: {
      eyebrow: "Walk-In Express Service",
      heading: "Bring it in broken. Walk out fixed today.",
      subheading:
        "Certified Philadelphia technicians repairing phones, tablets, MacBooks, and consoles with OEM-grade components.",
      ctaText: "Start Your Repair",
      ctaLink: "/schedule-repair",
      phone: "(215) 598-2090",
      hours: "Mon–Sat 10 AM – 7 PM",
      image:
        "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?auto=format&fit=crop&w=1600&q=85",
      accentColor: "#00807A",
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      phone: { type: "text" as const, label: "Phone Number" },
      hours: { type: "text" as const, label: "Store Hours" },
      image: createImagePickerField("Full-Bleed Background Photo"),
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.phone}
          {f.hours}
          {f.image}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      phone,
      hours,
      image,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroGlassOverlayBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-glass" customCss={customCss} visibility={visibility}>
        <div className="max-w-[1265px] mx-auto relative rounded-3xl sm:rounded-[32px] overflow-hidden min-h-[520px] flex flex-col justify-between p-5 sm:p-8 lg:p-10 bg-[#1d1c1a] shadow-sm">
          {image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              alt={heading}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/30" />

          <div className="relative z-10 flex justify-end">
            <div className="inline-flex flex-wrap items-center gap-3 px-4 py-2 rounded-full bg-[#1d1c1a]/75 backdrop-blur-md border border-white/15 text-xs text-white">
              {hours && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#5eead4]" />
                  <span>{hours}</span>
                </span>
              )}
              {phone && (
                <a
                  href={`tel:${phone.replace(/\D/g, "")}`}
                  className="inline-flex items-center gap-1.5 font-semibold hover:text-[#5eead4] transition"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{phone}</span>
                </a>
              )}
            </div>
          </div>

          <div className="relative z-10 max-w-xl rounded-3xl bg-[#1d1c1a]/80 backdrop-blur-xl border border-white/15 p-6 sm:p-8 text-white">
            {eyebrow && (
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5eead4] mb-2">
                {eyebrow}
              </span>
            )}
            <h1 className="text-2xl sm:text-4xl font-bold tracking-[-0.02em] leading-[1.12] mb-3 text-balance">
              {heading}
            </h1>
            {subheading && (
              <p className="text-xs sm:text-sm text-neutral-200 leading-relaxed mb-6">
                {subheading}
              </p>
            )}
            <Link
              href={ctaLink || "/schedule-repair"}
              style={{ backgroundColor: accentColor || "#00807A" }}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
            >
              <span>{ctaText || "Start Your Repair"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </HeroShell>
    ),
  },

  // 10. PHILADELPHIA 3-STORE LOCAL AUTHORITY HERO
  HeroLocalAuthorityBlock: {
    label: "10. Hero: Local 3-Store GEO",
    defaultProps: {
      eyebrow: "Serving West Philadelphia & University City",
      heading: "3 neighborhood repair labs—walk in anytime.",
      subheading:
        "Steps from the 52nd St Market-Frankford El, UPenn, and Drexel. Free diagnostics, OEM-grade parts, and same-day pickup.",
      ctaText: "Book Priority Bench",
      ctaLink: "/schedule-repair",
      accentColor: "#00807A",
      branches: [
        {
          name: "52nd St Flagship",
          address: "33 S 52nd St, Fl 2nd, Philadelphia, PA 19139",
          transit: "Steps from SEPTA MFL 52nd St Station & Route 52",
          hours: "Mon–Sat: 10:00 AM – 7:00 PM · Sun: Closed",
          phone: "(215) 598-2090",
          mapUrl: "https://share.google/gTlyWLewR88ToAdJQ",
          bookUrl: "/schedule-repair?store=1",
        },
        {
          name: "4016 Lancaster Ave",
          address: "4016 Lancaster Ave, Philadelphia, PA 19104",
          transit: "5-min walk from Drexel & UPenn, Route 10 Trolley",
          hours: "Mon–Sat: 10:00 AM – 7:00 PM · Sun: Closed",
          phone: "(215) 598-2090",
          mapUrl: "https://maps.google.com/?q=4016+Lancaster+Ave,+Philadelphia,+PA+19104",
          bookUrl: "/schedule-repair?store=2",
        },
        {
          name: "4060 Lancaster Ave",
          address: "4060 Lancaster Ave, Philadelphia, PA 19104",
          transit: "Two blocks from Penn Presbyterian Medical Center",
          hours: "Mon–Sat: 10:00 AM – 7:00 PM · Sun: Closed",
          phone: "(215) 598-2090",
          mapUrl: "https://maps.google.com/?q=4060+Lancaster+Ave,+Philadelphia,+PA+19104",
          bookUrl: "/schedule-repair?store=3",
        },
      ],
      locked: false,
      customCss: "",
    },
    fields: {
      eyebrow: { type: "text" as const, label: "Local GEO Eyebrow" },
      heading: { type: "text" as const, label: "Headline" },
      subheading: { type: "textarea" as const, label: "Subtitle" },
      ctaText: { type: "text" as const, label: "CTA Text" },
      ctaLink: { type: "text" as const, label: "CTA Link" },
      branches: {
        type: "array" as const,
        label: "Store Branches",
        getItemSummary: (b: LocalBranchItem) => b.name || "Store",
        arrayFields: {
          name: { type: "text" as const, label: "Branch Name" },
          address: { type: "text" as const, label: "Street Address" },
          transit: { type: "text" as const, label: "Transit / Landmark Note" },
          hours: { type: "text" as const, label: "Hours" },
          phone: { type: "text" as const, label: "Phone" },
          mapUrl: { type: "text" as const, label: "Google Maps URL" },
          bookUrl: { type: "text" as const, label: "Booking URL" },
        },
      },
      accentColor: createColorField("Accent Color"),
      ...ADV_FIELDS,
    },
    resolvePermissions: lockPerm,
    renderFields: ({ fields: f }: { fields: Record<string, ReactNode> }) =>
      tabs3(
        <>
          {f.eyebrow}
          {f.heading}
          {f.subheading}
          {f.ctaText}
          {f.ctaLink}
          {f.branches}
        </>,
        <>{f.accentColor}</>,
        f
      ),
    render: ({
      id,
      eyebrow,
      heading,
      subheading,
      ctaText,
      ctaLink,
      branches,
      accentColor,
      customCss,
      visibility,
    }: HeroComponents["HeroLocalAuthorityBlock"] & { id?: string }) => (
      <HeroShell id={id} prefix="hero-local" customCss={customCss} visibility={visibility}>
        <HeroLocalAuthorityView
          eyebrow={eyebrow}
          heading={heading}
          subheading={subheading}
          ctaText={ctaText}
          ctaLink={ctaLink}
          branches={branches || []}
          accentColor={accentColor || "#00807A"}
        />
      </HeroShell>
    ),
  },
};
