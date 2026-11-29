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
    detail:
      "Free replacement if any installed screen, battery, or soldered port develops a defect.",
  },
  {
    id: "display",
    label: "Touch & OLED",
    metric: "Dead-Pixel Free",
    detail:
      "Covers ghost touch, dead zones, discoloration, and backlight issues under normal use.",
  },
  {
    id: "data",
    label: "Data Privacy",
    metric: "0% Wiped",
    detail:
      "Hardware-only bench repair—your photos, messages, and apps stay untouched.",
  },
] as const;

const ANDROID_SPECS = [
  {
    id: "amoled",
    label: "AMOLED Service Packs",
    title: "Factory Frame Assemblies",
    detail:
      "Original-spec Samsung Galaxy & Pixel AMOLED frames with ultrasonic fingerprint calibration.",
  },
  {
    id: "fold",
    label: "Fold & Flip Hinges",
    title: "Inner Display & Hinge Alignment",
    detail:
      "Precision dust-free replacement for Galaxy Z Fold and Z Flip flex cables and inner glass.",
  },
  {
    id: "charging",
    label: "USB-C & Fast Charge",
    title: "Board-Level Port Soldering",
    detail:
      "Super Fast Charging 2.0 restored with OEM-grade USB-C connectors and IC diagnostics.",
  },
] as const;

const APPLE_SPECS = [
  {
    id: "truetone",
    label: "TrueTone & IC",
    title: "Original Sensor Calibration",
    detail:
      "Display EEPROM & ambient sensors transferred so TrueTone and Face ID remain intact.",
  },
  {
    id: "battery",
    label: "Battery Health",
    title: "Zero-Cycle OEM Cells",
    detail:
      "Fresh high-density lithium cells bench-tested for peak voltage stability and 800+ cycles.",
  },
  {
    id: "seal",
    label: "Water Seal",
    title: "Fresh Perimeter Gasket",
    detail:
      "Old adhesive is cleaned and replaced with a precision-cut dust & splash-resistant seal.",
  },
] as const;

const CPO_METRICS = [
  { value: "32-Pt", label: "Hardware QC" },
  { value: "≥ 90%", label: "Battery Health" },
  { value: "Clean", label: "IMEI Verified" },
] as const;

const CPO_HIGHLIGHTS = [
  "TrueTone, Face ID & camera sensors verified",
  "Ultrasonic sanitized + 90-day written warranty",
] as const;

export function GuaranteesBento(props: GuaranteesProps) {
  const [activeWarranty, setActiveWarranty] =
    useState<(typeof WARRANTY_PILLARS)[number]["id"]>("parts");
  const [activeAndroidSpec, setActiveAndroidSpec] =
    useState<(typeof ANDROID_SPECS)[number]["id"]>("amoled");
  const [activeAppleSpec, setActiveAppleSpec] =
    useState<(typeof APPLE_SPECS)[number]["id"]>("truetone");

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
  const currentAndroid =
    ANDROID_SPECS.find((s) => s.id === activeAndroidSpec) ?? ANDROID_SPECS[0];
  const currentApple =
    APPLE_SPECS.find((s) => s.id === activeAppleSpec) ?? APPLE_SPECS[0];

  return (
    <section className="bg-[#fcfcfc] py-14 sm:py-16 px-4 sm:px-6">
      <div className="max-w-[1265px] mx-auto space-y-6">
        {/* Clean Editorial Section Header — Tightly Aligned with Grid Edges */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00807A] mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00807A]" />
              <span>Bench Standards &amp; Genuine Components</span>
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-[32px] font-bold tracking-[-0.02em] text-[#1d1c1a] leading-[1.15]">
              Engineered guarantees backed by OEM-grade parts.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-600 lg:pb-1">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#1d1c1a] tabular-nums">90 Days</span>
              <span className="text-neutral-500">Warranty</span>
            </div>
            <span className="w-px h-3.5 bg-[#d9d9d6]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#1d1c1a] tabular-nums">32-Point</span>
              <span className="text-neutral-500">QC Audit</span>
            </div>
            <span className="w-px h-3.5 bg-[#d9d9d6]" aria-hidden="true" />
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-[#00807A]">ESD-Safe</span>
              <span className="text-neutral-500">Philly Labs</span>
            </div>
          </div>
        </div>

        {/* ROW 1: 7/5 Asymmetric Feature Row — Identical Padding & Matched Footer Baselines */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* CARD 1 (7 Cols): Flagship 90-Day Warranty Guarantee */}
          <div className="lg:col-span-7 relative rounded-3xl bg-[#1d1c1a] text-[#fcfcfc] p-7 sm:p-8 border border-black/15 overflow-hidden flex flex-col justify-between group">
            {/* Subtle Architectural Dot-Grid Texture */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(255,255,255,0.16) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-20 blur-3xl"
              style={{ backgroundColor: "#00807A" }}
            />

            <div className="relative z-10 flex-1 flex flex-col">
              {/* Top Row: Eyebrow + Title paired cleanly with framed 90-Day Seal */}
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5eead4] mb-3">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{c1.tag}</span>
                  </span>
                  <h3 className="text-2xl sm:text-[26px] font-bold tracking-[-0.015em] text-white leading-snug">
                    {c1.title}
                  </h3>
                </div>

                {/* Framed 90-Day Precision Stamp */}
                <div className="shrink-0 rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-2.5 text-right select-none">
                  <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white tabular-nums leading-none">
                    90
                    <span className="text-[11px] font-semibold text-[#5eead4] ml-1 uppercase">
                      Days
                    </span>
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.12em] text-neutral-400 mt-1">
                    Written Coverage
                  </div>
                </div>
              </div>

              <p className="text-xs sm:text-[13.5px] text-neutral-300 leading-relaxed max-w-xl mb-6">
                {c1.text}
              </p>

              {/* Interactive Coverage Spec Switcher */}
              <div className="mt-auto rounded-2xl bg-white/[0.06] border border-white/10 p-4">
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
                            : "bg-white/[0.06] text-neutral-300 hover:bg-white/15 hover:text-white"
                        }`}
                      >
                        {pillar.label}
                      </button>
                    );
                  })}
                  <span className="ml-auto text-[11px] font-semibold text-[#5eead4] tabular-nums hidden sm:inline">
                    {currentWarranty.metric}
                  </span>
                </div>
                <p className="text-xs text-neutral-200 leading-relaxed">
                  {currentWarranty.detail}
                </p>
              </div>
            </div>

            {/* Matched Footer Baseline */}
            <div className="relative z-10 mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <Link
                href={c1.linkHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#00807A] hover:bg-[#00655F] text-white text-xs font-semibold tracking-wide transition active:scale-95"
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
          <div className="lg:col-span-5 rounded-3xl bg-[#f5f4f0] p-7 sm:p-8 border border-[#e5e5e3] flex flex-col justify-between group hover:border-[#00807A]/50 transition-colors">
            <div className="flex-1 flex flex-col">
              <div className="flex items-center justify-between gap-3 mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#00807A]">
                  {c2.tag}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1d1c1a] bg-white border border-[#e5e5e3] px-2.5 py-1 rounded-full tabular-nums">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#00807A]" />
                  <span>32/32 Passed</span>
                </span>
              </div>

              <h3 className="text-2xl sm:text-[26px] font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2.5 leading-snug">
                {c2.title}
              </h3>
              <p className="text-xs sm:text-[13.5px] text-neutral-600 leading-relaxed mb-6">
                {c2.text}
              </p>

              {/* Clean 3-Stat Inspection Certificate Bar + Verification Lines */}
              <div className="mt-auto rounded-2xl bg-white border border-[#e5e5e3] p-4 space-y-3.5">
                <div className="grid grid-cols-3 divide-x divide-[#e5e5e3] text-center">
                  {CPO_METRICS.map((m) => (
                    <div key={m.label} className="px-2">
                      <div className="text-base sm:text-lg font-bold text-[#1d1c1a] tabular-nums leading-tight">
                        {m.value}
                      </div>
                      <div className="text-[10.5px] text-neutral-500 mt-0.5 leading-tight">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-[#f0efec] space-y-1.5">
                  {CPO_HIGHLIGHTS.map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-[11.5px] text-neutral-700"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00807A] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Matched Footer Baseline */}
            <div className="mt-6 pt-5 border-t border-[#e5e5e3] flex items-center justify-between gap-3">
              <Link
                href={c2.linkHref}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#1d1c1a] text-[#1d1c1a] hover:bg-[#1d1c1a] hover:text-white text-xs font-semibold transition active:scale-95"
              >
                <span>{c2.linkText}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <span className="text-[11px] text-neutral-500">Unlocked &amp; Tested</span>
            </div>
          </div>
        </div>

        {/* ROW 2: Balanced 6/6 Hardware Photo Showcase Row — Identical Visual Rhythm */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* CARD 3: Samsung Galaxy & Android Lab */}
          <div className="rounded-3xl bg-white border border-[#e5e5e3] overflow-hidden flex flex-col justify-between group hover:border-[#00807A]/50 hover:shadow-md transition-all">
            {/* Editorial Top Photo Frame */}
            <div className="relative h-56 w-full overflow-hidden bg-[#1d1c1a]">
              <Image
                src={c3.image}
                alt={c3.title}
                fill
                sizes="(max-width: 1024px) 100vw, 620px"
                unoptimized={!canOptimize(c3.image)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1a]/80 via-[#1d1c1a]/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1d1c1a]/85 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white">
                  <Cpu className="w-3.5 h-3.5 text-[#5eead4]" />
                  <span>{c3.tag}</span>
                </span>
                <span className="text-[10.5px] font-medium text-white/95 bg-black/45 backdrop-blur-xs px-2.5 py-1 rounded-full">
                  AMOLED · Z Fold · Pixel
                </span>
              </div>
            </div>

            <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between">
              <div className="flex-1 flex flex-col">
                <h3 className="text-xl sm:text-[22px] font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2 leading-snug">
                  {c3.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-neutral-600 leading-relaxed mb-5">
                  {c3.text}
                </p>

                {/* Interactive Android Bench Inspector */}
                <div className="mt-auto rounded-2xl bg-[#f5f4f0] border border-[#e5e5e3] p-4">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {ANDROID_SPECS.map((spec) => {
                      const active = spec.id === activeAndroidSpec;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveAndroidSpec(spec.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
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
                        {currentAndroid.title}
                      </div>
                      <p className="text-[11.5px] text-neutral-600 leading-relaxed mt-0.5">
                        {currentAndroid.detail}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-[#ecebe7] flex items-center justify-between gap-3">
                <Link
                  href={c3.linkHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1d1c1a] hover:bg-[#00807A] text-white text-xs font-semibold transition active:scale-95"
                >
                  <span>{c3.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <span className="text-[11px] text-neutral-500 font-medium">
                  OEM Service Packs
                </span>
              </div>
            </div>
          </div>

          {/* CARD 4: Apple & OEM-Grade Parts Calibration Showcase */}
          <div className="rounded-3xl bg-white border border-[#e5e5e3] overflow-hidden flex flex-col justify-between group hover:border-[#00807A]/50 hover:shadow-md transition-all">
            {/* Editorial Top Photo Frame — Exact Same Height & Proportions as Card 3 */}
            <div className="relative h-56 w-full overflow-hidden bg-[#1d1c1a]">
              <Image
                src={c4.image}
                alt={c4.title}
                fill
                sizes="(max-width: 1024px) 100vw, 620px"
                unoptimized={!canOptimize(c4.image)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1d1c1a]/80 via-[#1d1c1a]/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1d1c1a]/85 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white">
                  <Smartphone className="w-3.5 h-3.5 text-[#5eead4]" />
                  <span>{c4.tag}</span>
                </span>
                <span className="text-[10.5px] font-medium text-white/95 bg-black/45 backdrop-blur-xs px-2.5 py-1 rounded-full">
                  WISE Certified Lab
                </span>
              </div>
            </div>

            <div className="p-7 sm:p-8 flex-1 flex flex-col justify-between">
              <div className="flex-1 flex flex-col">
                <h3 className="text-xl sm:text-[22px] font-bold tracking-[-0.015em] text-[#1d1c1a] mb-2 leading-snug">
                  {c4.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-neutral-600 leading-relaxed mb-5">
                  {c4.text}
                </p>

                {/* Interactive Apple OEM Calibration Inspector */}
                <div className="mt-auto rounded-2xl bg-[#f5f4f0] border border-[#e5e5e3] p-4">
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {APPLE_SPECS.map((spec) => {
                      const active = spec.id === activeAppleSpec;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setActiveAppleSpec(spec.id)}
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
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

              <div className="mt-6 pt-5 border-t border-[#ecebe7] flex items-center justify-between gap-3">
                <Link
                  href={c4.linkHref}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1d1c1a] hover:bg-[#00807A] text-white text-xs font-semibold transition active:scale-95"
                >
                  <span>{c4.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <span className="text-[11px] text-neutral-500 font-medium">
                  ESD Bench Calibrated
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
