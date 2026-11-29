"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Smartphone,
  Sliders,
} from "lucide-react";
import {
  GUARANTEES_DEFAULTS,
  pickText,
  type GuaranteeCard,
  type GuaranteesProps,
} from "./sectionContent";

// next/image can only resize images from these hosts (next.config.mjs) or local files.
const OPTIMIZED_HOSTS = ["images.unsplash.com", "plus.unsplash.com", "images.pexels.com"];
function canOptimize(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    return OPTIMIZED_HOSTS.includes(new URL(src).hostname);
  } catch {
    return false;
  }
}

const WARRANTY_PILLARS = [
  {
    id: "parts",
    label: "Parts & Labor",
    metric: "100% Covered",
    detail: "Free replacement if any installed screen, battery, or soldered port develops a defect.",
  },
  {
    id: "display",
    label: "Touch & OLED",
    metric: "Dead-Pixel Free",
    detail: "Covers ghost touch, dead zones, discoloration, and backlight issues under normal use.",
  },
  {
    id: "data",
    label: "Data Privacy",
    metric: "0% Wiped",
    detail: "Hardware-only bench repair—your photos, messages, and apps stay untouched.",
  },
] as const;

const APPLE_SPECS = [
  {
    id: "truetone",
    label: "TrueTone & IC",
    title: "Original Sensor Calibration",
    detail: "Display EEPROM & ambient sensors transferred so TrueTone and Face ID remain intact.",
  },
  {
    id: "battery",
    label: "Battery Health",
    title: "Zero-Cycle OEM Cells",
    detail: "Fresh high-density lithium cells bench-tested for peak voltage stability and 800+ cycles.",
  },
  {
    id: "seal",
    label: "Water Seal",
    title: "Fresh Perimeter Gasket",
    detail: "Old adhesive is cleaned and replaced with a precision-cut dust & splash-resistant seal.",
  },
] as const;

const CPO_CHECKS = [
  "32-Point Hardware QC",
  "Battery Health ≥ 90%",
  "Clean IMEI Verified",
  "TrueTone & Biometrics",
  "Ultrasonic Sanitized",
  "Warranty Included",
] as const;

export function GuaranteesBento(props: GuaranteesProps) {
  const [activeWarranty, setActiveWarranty] = useState<(typeof WARRANTY_PILLARS)[number]["id"]>("parts");
  const [activeAppleSpec, setActiveAppleSpec] = useState<(typeof APPLE_SPECS)[number]["id"]>("truetone");

  // Four editable bento slots (Warranty, Pre-Owned, Android Lab, Apple OEM); each field falls back cleanly.
  const card = (i: number): GuaranteeCard => {
    const fallback = GUARANTEES_DEFAULTS.cards[i];
    const given = props.cards?.[i];
    return {
      tag: pickText(given?.tag, fallback.tag),
      title: pickText(given?.title, fallback.title),
      text: pickText(given?.text, fallback.text),
      linkText: pickText(given?.linkText, fallback.linkText),
      linkHref: pickText(given?.linkHref, fallback.linkHref),
      image: pickText(given?.image, fallback.image),
    };
  };

  const [c1, c2, c3, c4] = [card(0), card(1), card(2), card(3)];
  const currentWarranty =
    WARRANTY_PILLARS.find((p) => p.id === activeWarranty) ?? WARRANTY_PILLARS[0];
  const currentApple =
    APPLE_SPECS.find((s) => s.id === activeAppleSpec) ?? APPLE_SPECS[0];

  return (
    <section className="bg-[#fcfcfc] py-12 sm:py-16 px-3 sm:px-6">
      <div className="max-w-[1265px] mx-auto space-y-6">
        {/* Editorial Hardware-Lab Header Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 px-1">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00807A] mb-2">
              <span className="w-2 h-2 rounded-full bg-[#00807A]" />
              <span>Bench Standards &amp; Genuine Components</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[34px] font-bold tracking-[-0.02em] text-[#1d1c1a] leading-tight text-balance">
              Engineered guarantees backed by OEM-grade parts.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs text-neutral-600 border border-[#e5e5e3] bg-white rounded-2xl px-4 py-2.5 shadow-2xs self-start lg:self-auto">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#1d1c1a] tabular-nums">90 Days</span>
              <span className="text-neutral-500">Warranty</span>
            </div>
            <span className="w-px h-3.5 bg-[#e5e5e3]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#1d1c1a] tabular-nums">32-Point</span>
              <span className="text-neutral-500">QC Audit</span>
            </div>
            <span className="w-px h-3.5 bg-[#e5e5e3]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#00807A]">ESD-Safe</span>
              <span className="text-neutral-500">Philly Labs</span>
            </div>
          </div>
        </div>

        {/* ROW 1: 12-Col Asymmetric Bento (7-Col Dark Architectural Warranty + 5-Col Warm Stone CPO Certificate) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CARD 1 (7 Cols): Flagship 90-Day Warranty Guarantee */}
          <div className="lg:col-span-7 relative rounded-3xl bg-[#1d1c1a] text-[#fcfcfc] p-6 sm:p-8 lg:p-9 border border-black/15 overflow-hidden flex flex-col justify-between group">
            {/* Subtle Architectural Dot-Grid Texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            {/* Soft Teal Ambient Glow (Restrained, Corner-Only) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl"
              style={{ backgroundColor: "#00807A" }}
            />

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-neutral-300 bg-white/10 border border-white/10 px-3 py-1 rounded-full">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#5eead4]" />
                    <span>{c1.tag}</span>
                  </span>
                </div>

                {/* Big Precision Display Stamp */}
                <div className="text-right shrink-0 select-none">
                  <div className="text-3xl sm:text-4xl font-bold tracking-tight text-white tabular-nums leading-none">
                    90<span className="text-sm font-semibold text-[#5eead4] ml-1">DAYS</span>
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.14em] text-neutral-400 mt-1">
                    Written Coverage
                  </div>
                </div>
              </div>

              <h3 className="text-2xl sm:text-[28px] font-bold tracking-[-0.015em] text-white mb-2.5 leading-snug max-w-xl">
                {c1.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-xl mb-6">
                {c1.text}
              </p>

              {/* Interactive Coverage Spec Switcher */}
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 mb-6 backdrop-blur-xs">
                <div className="flex flex-wrap items-center gap-1.5 mb-3">
                  {WARRANTY_PILLARS.map((pillar) => {
                    const active = pillar.id === activeWarranty;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveWarranty(pillar.id)}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                          active
                            ? "bg-[#00807A] text-white shadow-xs"
                            : "bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {pillar.label}
                      </button>
                    );
                  })}
                  <span className="ml-auto text-[11px] font-bold text-[#5eead4] tabular-nums hidden sm:inline">
                    {currentWarranty.metric}
                  </span>
                </div>
                <p className="text-xs text-neutral-200 leading-relaxed">
                  {currentWarranty.detail}
                </p>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
              <Link
                href={c1.linkHref}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#00807A] hover:bg-[#00655F] text-white text-xs font-semibold tracking-wide transition shadow-sm active:scale-95"
              >
                <span>{c1.linkText}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <span className="text-[11px] text-neutral-400">
                Valid at all 3 Philadelphia branches
              </span>
            </div>
          </div>

          {/* CARD 2 (5 Cols): Certified Pre-Owned Inspection Certificate */}
          <div className="lg:col-span-5 rounded-3xl bg-[#f5f4f0] p-6 sm:p-8 border border-[#e5e5e3] flex flex-col justify-between group hover:border-[#00807A]/50 transition-colors">
            <div>
              <div className="flex items-center justify-between gap-3 mb-5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#00807A]">
                  {c2.tag}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d1c1a] bg-white border border-[#e5e5e3] px-2.5 py-1 rounded-full tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00807A]" />
                  <span>32/32 Passed</span>
                </span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2.5 leading-snug">
                {c2.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-6">
                {c2.text}
              </p>

              {/* Hardware Inspection Certificate Grid */}
              <div className="grid grid-cols-2 gap-2 mb-6">
                {CPO_CHECKS.map((check) => (
                  <div
                    key={check}
                    className="flex items-center gap-2 bg-white/90 border border-[#e5e5e3] rounded-xl px-3 py-2 text-[11.5px] font-medium text-[#1d1c1a]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#00807A] shrink-0" />
                    <span className="truncate">{check}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#e5e5e3]">
              <Link
                href={c2.linkHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#1d1c1a] text-[#1d1c1a] hover:bg-[#1d1c1a] hover:text-white text-xs font-semibold transition active:scale-95"
              >
                <span>{c2.linkText}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* ROW 2: 12-Col Asymmetric Visual Bento (5-Col Android Lab + 7-Col Apple OEM Interactive Showcase) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CARD 3 (5 Cols): Samsung Galaxy & Android Specialists */}
          <div className="lg:col-span-5 rounded-3xl bg-white border border-[#e5e5e3] overflow-hidden flex flex-col justify-between group hover:border-[#00807A]/50 hover:shadow-md transition-all">
            {/* Editorial Top Photo Frame */}
            <div className="relative h-48 sm:h-52 w-full overflow-hidden bg-[#1d1c1a]">
              <Image
                src={c3.image}
                alt={c3.title}
                fill
                sizes="(max-width: 1024px) 100vw, 520px"
                unoptimized={!canOptimize(c3.image)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1a]/80 via-[#1d1c1a]/20 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1d1c1a]/85 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white">
                  <Cpu className="w-3 h-3 text-[#5eead4]" />
                  <span>{c3.tag}</span>
                </span>
                <span className="text-[10.5px] font-medium text-white/90 bg-black/45 backdrop-blur-xs px-2.5 py-1 rounded-full">
                  AMOLED · Z Fold · Pixel
                </span>
              </div>
            </div>

            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-xl font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2 leading-snug">
                  {c3.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-5">
                  {c3.text}
                </p>
              </div>

              <div className="pt-4 border-t border-neutral-100 flex items-center justify-between">
                <Link
                  href={c3.linkHref}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00807A] hover:text-[#1d1c1a] transition-colors"
                >
                  <span>{c3.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <span className="text-[11px] text-neutral-400 font-medium">OEM Service Packs</span>
              </div>
            </div>
          </div>

          {/* CARD 4 (7 Cols): Apple & OEM-Grade Parts Calibration Showcase */}
          <div className="lg:col-span-7 rounded-3xl bg-white border border-[#e5e5e3] overflow-hidden grid grid-cols-1 md:grid-cols-12 group hover:border-[#00807A]/50 hover:shadow-md transition-all">
            {/* Left Interactive Bench Panel */}
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#00807A] mb-3">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{c4.tag}</span>
                </div>

                <h3 className="text-xl sm:text-2xl font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2.5 leading-snug">
                  {c4.title}
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-5">
                  {c4.text}
                </p>

                {/* Interactive OEM Calibration Inspector */}
                <div className="rounded-2xl bg-[#f5f4f0] border border-[#e5e5e3] p-4 mb-6">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {APPLE_SPECS.map((spec) => {
                      const active = spec.id === activeAppleSpec;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveAppleSpec(spec.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                            active
                              ? "bg-[#1d1c1a] text-white"
                              : "bg-white text-neutral-600 border border-[#e5e5e3] hover:text-[#1d1c1a]"
                          }`}
                        >
                          {spec.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-start gap-2 pt-1">
                    <Sliders className="w-3.5 h-3.5 text-[#00807A] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-bold text-[#1d1c1a]">
                        {currentApple.title}
                      </div>
                      <p className="text-[11.5px] text-neutral-600 leading-relaxed mt-0.5">
                        {currentApple.detail}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <Link
                  href={c4.linkHref}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1d1c1a] hover:bg-[#00807A] text-white text-xs font-semibold transition active:scale-95"
                >
                  <span>{c4.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            {/* Right Full-Height Editorial Photo Column */}
            <div className="md:col-span-5 relative min-h-[240px] md:min-h-full bg-[#1d1c1a] overflow-hidden">
              <Image
                src={c4.image}
                alt={c4.title}
                fill
                sizes="(max-width: 768px) 100vw, 340px"
                unoptimized={!canOptimize(c4.image)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1a]/85 via-[#1d1c1a]/15 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-[#1d1c1a]/85 backdrop-blur-md border border-white/15 p-3.5 text-white">
                <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#5eead4] mb-0.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>WISE Certified Lab</span>
                </div>
                <div className="text-xs text-neutral-200 leading-snug">
                  OEM-spec display &amp; battery calibration on ESD benches.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
