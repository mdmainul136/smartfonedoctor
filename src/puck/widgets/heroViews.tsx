"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pause,
  Phone,
  Play,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { BuilderLink as Link } from "../host";

export interface HeroSlideItem {
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaText: string;
  ctaLink: string;
  secondaryCtaText: string;
  secondaryCtaLink: string;
  statLabel: string;
  statValue: string;
  image: string;
  imageAlt: string;
}

/**
 * Hero #1: Cinematic Auto-Progress Hero Slider.
 * Crossfade + subtle Ken-Burns motion + live progress bar + pause-on-hover + keyboard navigation.
 */
export function HeroSliderView({
  slides,
  autoplay,
  intervalSeconds,
  accentColor,
}: {
  slides: HeroSlideItem[];
  autoplay: boolean;
  intervalSeconds: number;
  accentColor: string;
}) {
  const safeSlides = slides.length > 0 ? slides : [];
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const count = safeSlides.length;
  const idx = count > 0 ? active % count : 0;
  const durationMs = Math.max(3, Math.min(15, Number(intervalSeconds) || 6)) * 1000;

  useEffect(() => {
    if (!autoplay || paused || count <= 1) {
      return;
    }
    const start = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / durationMs) * 100);
      setProgress(pct);
      if (elapsed >= durationMs) {
        setActive((prev) => (prev + 1) % count);
        setProgress(0);
      }
    }, 60);
    return () => clearInterval(tick);
  }, [active, autoplay, paused, count, durationMs]);

  if (count === 0) return null;

  const current = safeSlides[idx];
  const goTo = (nextIdx: number) => {
    setActive((nextIdx + count) % count);
    setProgress(0);
  };

  return (
    <div
      className="max-w-[1265px] mx-auto relative rounded-3xl sm:rounded-[32px] overflow-hidden bg-[#1d1c1a] text-[#fcfcfc] min-h-[540px] sm:min-h-[590px] flex flex-col justify-between shadow-sm border border-black/10 select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") goTo(idx - 1);
        if (e.key === "ArrowRight") goTo(idx + 1);
      }}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured Repair Services Slider"
    >
      {/* Background Slides with Smooth Crossfade & Subtle Ken-Burns Scale */}
      {safeSlides.map((slide, i) => {
        const isCurrent = i === idx;
        return (
          <div
            key={i}
            aria-hidden={!isCurrent}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              isCurrent ? "opacity-100 z-0" : "opacity-0 z-0 pointer-events-none"
            }`}
          >
            {slide.image && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={slide.image}
                alt={slide.imageAlt || slide.heading}
                className={`w-full h-full object-cover object-center transition-transform duration-[6000ms] ease-out ${
                  isCurrent ? "scale-105" : "scale-100"
                }`}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#1d1c1a]/95 via-[#1d1c1a]/72 to-[#1d1c1a]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1a]/85 via-transparent to-[#1d1c1a]/25" />
          </div>
        );
      })}

      {/* Top Row: Eyebrow + Floating Glass Stat Card */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-4 px-6 sm:px-12 lg:px-14 pt-7 sm:pt-10">
        {current.eyebrow ? (
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-xs font-medium text-[#fcfcfc] tracking-wide">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: accentColor }}
            />
            <span>{current.eyebrow}</span>
          </span>
        ) : (
          <span />
        )}

        {(current.statValue || current.statLabel) && (
          <div className="hidden sm:flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#1d1c1a]/75 backdrop-blur-md border border-white/15">
            <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: "#5eead4" }} />
            <div className="leading-tight">
              <div className="text-sm font-bold text-white tabular-nums">
                {current.statValue}
              </div>
              <div className="text-[10.5px] text-neutral-300">{current.statLabel}</div>
            </div>
          </div>
        )}
      </div>

      {/* Middle Row: Editorial Typography & Dual Pill CTAs */}
      <div className="relative z-10 px-6 sm:px-12 lg:px-14 py-8 max-w-2xl">
        <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.025em] leading-[1.08] text-white mb-4 text-balance">
          {current.heading}
        </h1>
        {current.subheading && (
          <p className="text-sm sm:text-base text-neutral-200/90 leading-relaxed max-w-xl mb-8">
            {current.subheading}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {current.ctaText && (
            <Link
              href={current.ctaLink || "/schedule-repair"}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-md hover:brightness-110 transition active:scale-95"
            >
              <span>{current.ctaText}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          {current.secondaryCtaText && (
            <Link
              href={current.secondaryCtaLink || "/repairs"}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/20 text-white text-sm font-semibold transition"
            >
              <span>{current.secondaryCtaText}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Bottom Floating Glass Control Dock */}
      <div className="relative z-10 px-4 sm:px-10 lg:px-14 pb-5 sm:pb-7">
        <div className="rounded-2xl bg-[#1d1c1a]/75 backdrop-blur-xl border border-white/15 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Slide Tabs with Live Progress */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
            {safeSlides.map((slide, i) => {
              const isCurrent = i === idx;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  className={`text-left px-3 py-2 rounded-xl transition cursor-pointer ${
                    isCurrent
                      ? "bg-white/12 text-white"
                      : "text-neutral-400 hover:bg-white/5 hover:text-neutral-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold mb-1.5">
                    <span className="truncate">
                      <span className="tabular-nums opacity-70 mr-1.5">
                        0{i + 1}
                      </span>
                      {slide.eyebrow || slide.heading}
                    </span>
                  </div>
                  <div className="h-[2.5px] w-full rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-75"
                      style={{
                        backgroundColor: accentColor,
                        width: isCurrent
                          ? autoplay && !paused
                            ? `${progress}%`
                            : "100%"
                          : i < idx
                          ? "100%"
                          : "0%",
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Controls: Play/Pause + Prev/Next */}
          {count > 1 && (
            <div className="flex items-center justify-end gap-1.5 shrink-0 pl-2 sm:border-l sm:border-white/10">
              <span className="text-[11px] font-semibold text-neutral-300 tabular-nums mr-1.5">
                0{idx + 1} / 0{count}
              </span>
              {autoplay && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "Resume slideshow" : "Pause slideshow"}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => goTo(idx - 1)}
                aria-label="Previous slide"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => goTo(idx + 1)}
                aria-label="Next slide"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface DeviceFinderTab {
  name: string;
  priceFrom: string;
  turnaround: string;
  fixes: string;
  ctaLink: string;
}

/**
 * Hero #4: Interactive Device Quick-Finder Hero.
 */
export function HeroDeviceFinderView({
  eyebrow,
  heading,
  subheading,
  tabs,
  accentColor,
}: {
  eyebrow: string;
  heading: string;
  subheading: string;
  tabs: DeviceFinderTab[];
  accentColor: string;
}) {
  const safeTabs = tabs.length > 0 ? tabs : [];
  const [selected, setSelected] = useState(0);
  const current = safeTabs[selected % Math.max(1, safeTabs.length)];

  return (
    <div className="max-w-[1265px] mx-auto rounded-3xl sm:rounded-[32px] bg-[#1d1c1a] text-[#fcfcfc] p-6 sm:p-10 lg:p-12 border border-black/15 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 space-y-4">
          {eyebrow && (
            <span className="inline-block px-3.5 py-1 rounded-full bg-white/12 border border-white/10 text-xs font-medium text-neutral-200">
              {eyebrow}
            </span>
          )}
          <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-[-0.02em] leading-[1.12] text-white text-balance">
            {heading}
          </h1>
          {subheading && (
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-lg">
              {subheading}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#5eead4]" />
              20–45 Min Bench Time
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#5eead4]" />
              90-Day Written Warranty
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl bg-white text-[#1d1c1a] p-5 sm:p-6 shadow-xl border border-[#e5e5e3]">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 mb-3">
              Select Your Device for Instant Estimate
            </div>
            <div className="flex flex-wrap gap-1.5 mb-5">
              {safeTabs.map((tab, i) => {
                const isActive = i === selected;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelected(i)}
                    style={isActive ? { backgroundColor: accentColor, color: "#ffffff" } : undefined}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                      isActive
                        ? "shadow-xs"
                        : "bg-[#f5f4f0] text-neutral-700 hover:bg-neutral-200"
                    }`}
                  >
                    {tab.name}
                  </button>
                );
              })}
            </div>

            {current && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#f5f4f0] border border-[#e5e5e3]">
                  <div>
                    <div className="text-[10.5px] uppercase tracking-wider text-neutral-500 font-semibold">
                      Starting Price
                    </div>
                    <div className="text-xl font-bold text-[#1d1c1a] tabular-nums mt-0.5">
                      {current.priceFrom}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] uppercase tracking-wider text-neutral-500 font-semibold">
                      Avg Turnaround
                    </div>
                    <div className="text-xl font-bold tabular-nums mt-0.5" style={{ color: accentColor }}>
                      {current.turnaround}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                    Common {current.name} Fixes
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {current.fixes
                      .split(",")
                      .map((f) => f.trim())
                      .filter(Boolean)
                      .map((fix) => (
                        <span
                          key={fix}
                          className="text-xs font-medium text-[#1d1c1a] bg-white border border-[#e5e5e3] px-2.5 py-1 rounded-lg"
                        >
                          {fix}
                        </span>
                      ))}
                  </div>
                </div>

                <Link
                  href={current.ctaLink || "/schedule-repair"}
                  style={{ backgroundColor: accentColor }}
                  className="w-full py-3.5 px-6 rounded-full text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:brightness-110 transition active:scale-95"
                >
                  <span>Book {current.name} Repair</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hero #5: Interactive Before / After Repair Reveal Hero.
 */
export function HeroBeforeAfterView({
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
}: {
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
}) {
  const [pos, setPos] = useState(50);
  const boxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const updatePos = (clientX: number) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos(Math.min(95, Math.max(5, ((clientX - rect.left) / rect.width) * 100)));
  };

  return (
    <div className="max-w-[1265px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
      <div className="lg:col-span-6 space-y-5">
        {eyebrow && (
          <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#e5e5e3] text-xs font-semibold text-[#1d1c1a]">
            <Sliders className="w-3.5 h-3.5" style={{ color: accentColor }} />
            <span>{eyebrow}</span>
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.025em] leading-[1.12] text-[#1d1c1a] text-balance">
          {heading}
        </h1>
        {subheading && (
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-lg">
            {subheading}
          </p>
        )}
        <div className="pt-1 flex flex-wrap items-center gap-3">
          <Link
            href={ctaLink || "/schedule-repair"}
            style={{ backgroundColor: accentColor }}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
          >
            <span>{ctaText || "Book Screen Repair"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <span className="text-xs text-neutral-500">Drag slider to compare OEM quality</span>
        </div>
      </div>

      <div className="lg:col-span-6">
        <div
          ref={boxRef}
          className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-[#e5e5e3] shadow-md select-none touch-none bg-[#1d1c1a]"
          onPointerDown={(e) => {
            draggingRef.current = true;
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
            updatePos(e.clientX);
          }}
          onPointerMove={(e) => draggingRef.current && updatePos(e.clientX)}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
        >
          {afterImage && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={afterImage}
              alt={afterLabel || "Repaired"}
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          {beforeImage && (
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={beforeImage}
                alt={beforeLabel || "Before Repair"}
                draggable={false}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-[#1d1c1a]/80 backdrop-blur-md text-[11px] font-semibold text-white">
            {beforeLabel || "Before"}
          </span>
          <span
            className="absolute top-4 right-4 px-3 py-1 rounded-full text-[11px] font-semibold text-white shadow-xs"
            style={{ backgroundColor: accentColor }}
          >
            {afterLabel || "After OEM Fix"}
          </span>
          <div
            className="absolute inset-y-0 w-0.5 bg-white shadow-md pointer-events-none"
            style={{ left: `${pos}%` }}
          />
          <button
            type="button"
            role="slider"
            aria-label="Compare before and after repair"
            aria-valuemin={5}
            aria-valuemax={95}
            aria-valuenow={Math.round(pos)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft") setPos((p) => Math.max(5, p - 5));
              if (e.key === "ArrowRight") setPos((p) => Math.min(95, p + 5));
            }}
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white text-[#1d1c1a] shadow-lg border border-neutral-200 flex items-center justify-center font-bold text-xs cursor-ew-resize"
            style={{ left: `${pos}%` }}
          >
            ⇄
          </button>
        </div>
      </div>
    </div>
  );
}

export interface LabSpecTab {
  label: string;
  headline: string;
  detail: string;
}

/**
 * Hero #7: Dark Hardware-Lab Spotlight with Interactive Spec Tabs.
 */
export function HeroDarkLabView({
  eyebrow,
  heading,
  subheading,
  ctaText,
  ctaLink,
  image,
  specs,
  accentColor,
}: {
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  specs: LabSpecTab[];
  accentColor: string;
}) {
  const safeSpecs = specs.length > 0 ? specs : [];
  const [tab, setTab] = useState(0);
  const activeSpec = safeSpecs[tab % Math.max(1, safeSpecs.length)];

  return (
    <div className="max-w-[1265px] mx-auto rounded-3xl sm:rounded-[32px] bg-[#1d1c1a] text-[#fcfcfc] border border-black/15 overflow-hidden relative shadow-sm">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 p-6 sm:p-10 lg:p-14 flex flex-col justify-between">
          <div>
            {eyebrow && (
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#5eead4] mb-4">
                {eyebrow}
              </div>
            )}
            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.025em] leading-[1.1] text-white mb-4 text-balance">
              {heading}
            </h1>
            {subheading && (
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed max-w-xl mb-7">
                {subheading}
              </p>
            )}

            {safeSpecs.length > 0 && activeSpec && (
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-7 max-w-xl">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {safeSpecs.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={i === tab}
                      onClick={() => setTab(i)}
                      style={i === tab ? { backgroundColor: accentColor, color: "#ffffff" } : undefined}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        i === tab
                          ? ""
                          : "bg-white/5 text-neutral-300 hover:bg-white/10"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="text-sm font-bold text-white">{activeSpec.headline}</div>
                <p className="text-xs text-neutral-300 leading-relaxed mt-1">{activeSpec.detail}</p>
              </div>
            )}
          </div>

          <div>
            <Link
              href={ctaLink || "/schedule-repair"}
              style={{ backgroundColor: accentColor }}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
            >
              <span>{ctaText || "Book Bench Diagnostic"}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[280px] lg:min-h-full bg-black/30">
          {image && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={image}
              alt={heading}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#1d1c1a] via-[#1d1c1a]/25 to-transparent" />
        </div>
      </div>
    </div>
  );
}

export interface LocalBranchItem {
  name: string;
  address: string;
  transit: string;
  hours: string;
  phone: string;
  mapUrl: string;
  bookUrl: string;
}

/**
 * Hero #10: Philadelphia 3-Store Authority Hero with Interactive Branch Switcher.
 */
export function HeroLocalAuthorityView({
  eyebrow,
  heading,
  subheading,
  ctaText,
  ctaLink,
  branches,
  accentColor,
}: {
  eyebrow: string;
  heading: string;
  subheading: string;
  ctaText: string;
  ctaLink: string;
  branches: LocalBranchItem[];
  accentColor: string;
}) {
  const safeBranches = branches.length > 0 ? branches : [];
  const [active, setActive] = useState(0);
  const branch = safeBranches[active % Math.max(1, safeBranches.length)];

  return (
    <div className="max-w-[1265px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      <div className="lg:col-span-6 space-y-5">
        {eyebrow && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: accentColor }}>
            <MapPin className="w-3.5 h-3.5" />
            <span>{eyebrow}</span>
          </span>
        )}
        <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-[-0.025em] leading-[1.12] text-[#1d1c1a] text-balance">
          {heading}
        </h1>
        {subheading && (
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-lg">
            {subheading}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={ctaLink || "/schedule-repair"}
            style={{ backgroundColor: accentColor }}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full text-white text-sm font-semibold shadow-sm hover:brightness-110 transition active:scale-95"
          >
            <span>{ctaText || "Schedule Walk-In"}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          {branch?.phone && (
            <a
              href={`tel:${branch.phone.replace(/\D/g, "")}`}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-[#1d1c1a] text-[#1d1c1a] hover:bg-[#1d1c1a] hover:text-white text-sm font-semibold transition"
            >
              <Phone className="w-4 h-4" />
              <span>{branch.phone}</span>
            </a>
          )}
        </div>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-3xl bg-[#f5f4f0] border border-[#e5e5e3] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {safeBranches.map((b, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  i === active
                    ? "bg-[#1d1c1a] text-white"
                    : "bg-white text-neutral-700 border border-[#e5e5e3] hover:border-neutral-400"
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>

          {branch && (
            <div className="rounded-2xl bg-white border border-[#e5e5e3] p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-base font-bold text-[#1d1c1a]">{branch.name}</div>
                  <div className="text-xs text-neutral-600 mt-0.5">{branch.address}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#f5f4f0] text-[11px] font-semibold text-[#00807A] shrink-0">
                  Walk-Ins Open
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-neutral-600 pt-2 border-t border-neutral-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span>{branch.hours}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  <span>{branch.transit}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Link
                  href={branch.bookUrl || "/schedule-repair"}
                  style={{ backgroundColor: accentColor }}
                  className="px-4 py-2 rounded-full text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:brightness-110 transition"
                >
                  <span>Book This Branch</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                {branch.mapUrl && (
                  <a
                    href={branch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-full bg-[#f5f4f0] hover:bg-neutral-200 text-[#1d1c1a] text-xs font-semibold transition"
                  >
                    Google Maps Directions
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
