import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Calendar,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
  Navigation,
} from "lucide-react";
import Footer from "@/components/layout/Footer";
import { getCmsPage } from "@/actions/cmsPages";
import { getAppSystemSettingsAction } from "@/actions/settings";
import {
  getLocationStores,
  summarizeStoreMetrics,
  getLiveStoreMetricsById,
  type StoreGoogleMetrics,
} from "@/lib/locationStores";
import { brandTitle } from "@/lib/seoTitle";
import { JsonLd, buildBreadcrumbSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const [page, sysRes, { branches }] = await Promise.all([
    getCmsPage("/contact"),
    getAppSystemSettingsAction(),
    getLocationStores(),
  ]);

  const sys = sysRes.success ? sysRes.data : undefined;
  const siteName = sys?.siteName || "SmartFoneDoctor";
  const phone = sys?.supportPhone || branches[0]?.phone || "(215) 598-2090";

  const title =
    page?.title ||
    `Contact ${siteName} | Phone & Computer Repair in Philadelphia, PA`;
  const description =
    page?.metaDesc ||
    `Contact ${siteName} in Philadelphia. Call ${phone} or visit our active repair locations for same-day iPhone, MacBook, iPad, and console repair.`;
  const canonicalUrl = page?.canonicalUrl || "https://smartfonedoctor.com/contact";

  return {
    title: brandTitle(title),
    description,
    keywords:
      page?.keywords && page.keywords.length > 0
        ? page.keywords
        : [
          `Contact ${siteName}`,
          "Phone repair Philadelphia phone number",
          `${siteName} Philadelphia address`,
          "Cell phone repair near me Philadelphia",
          "Book device repair Philadelphia",
        ],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName,
      type: "website",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    other: {
      "geo.region": "US-PA",
      "geo.placename": "Philadelphia",
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function ContactPage() {
  const [{ branches, mapStores }, liveMetrics, sysRes] = await Promise.all([
    getLocationStores(),
    getLiveStoreMetricsById(),
    getAppSystemSettingsAction(),
  ]);

  const sys = sysRes.success ? sysRes.data : undefined;
  const siteName = sys?.siteName || "SmartFoneDoctor";
  const supportPhone = sys?.supportPhone || branches[0]?.phone || "+1 (215) 598-2090";
  const supportPhoneHref = `tel:${supportPhone.replace(/[^+\d]/g, "")}`;
  const supportEmail = sys?.supportEmail || branches[0]?.email || "support@smartfonedoctor.com";
  const defaultHours = branches[0]?.businessHours || "Mon - Sat: 10:00 AM - 7:00 PM";

  const activeMetrics: Record<number, StoreGoogleMetrics> = {};
  for (const b of branches) {
    if (liveMetrics[b.id]) activeMetrics[b.id] = liveMetrics[b.id];
  }
  const { totalReviews, avgRating } = summarizeStoreMetrics(
    Object.keys(activeMetrics).length > 0 ? activeMetrics : liveMetrics
  );

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Contact Us", url: "/contact" },
  ]);

  const contactPageSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: `Contact ${siteName} Philadelphia`,
    url: "https://smartfonedoctor.com/contact",
    mainEntity: {
      "@type": "LocalBusiness",
      name: siteName,
      telephone: supportPhone,
      email: supportEmail,
      areaServed: "Philadelphia, PA",
    },
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900 flex flex-col">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={contactPageSchema} />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-slate-950 text-white py-16 md:py-20 border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-4">
              <MessageSquare className="w-3.5 h-3.5" />
              Same-Day Walk-In & Bench Support · {avgRating}★ ({totalReviews}+ Reviews)
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
              Contact {siteName} in Philadelphia
            </h1>
            <p className="mt-4 text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed">
              Need an instant repair quote, part availability check, or help with an active ticket? Call us directly, walk into one of our {branches.length} Philadelphia repair locations, or book your repair online.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={supportPhoneHref}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#009691] hover:bg-[#007f7b] text-white font-semibold text-sm transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call {supportPhone}
              </a>
              <Link
                href="/schedule-repair"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white text-slate-900 hover:bg-slate-100 font-semibold text-sm transition-colors"
              >
                <Calendar className="w-4 h-4" />
                Schedule a Repair
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/repair-status"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors"
              >
                Track Repair Status
              </Link>
            </div>
          </div>
        </section>

        {/* Direct Contact Channels */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#009691] flex items-center justify-center mb-4">
                <Phone className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Call for Instant Quote</h2>
              <p className="text-sm text-slate-600 mt-1">
                Speak directly with our Philadelphia repair bench for part availability and same-day turnaround estimates.
              </p>
              <a
                href={supportPhoneHref}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#009691] hover:underline"
              >
                {supportPhone}
              </a>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#009691] flex items-center justify-center mb-4">
                <Mail className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Email Support</h2>
              <p className="text-sm text-slate-600 mt-1">
                Questions about business accounts, mail-in repairs, or warranty coverage? Send us an email anytime.
              </p>
              <a
                href={`mailto:${supportEmail}`}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#009691] hover:underline break-all"
              >
                {supportEmail}
              </a>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#009691] flex items-center justify-center mb-4">
                <Clock className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">Walk-In Hours</h2>
              <p className="text-sm text-slate-600 mt-1">
                No appointment required for diagnostics. Most screen & battery repairs finish in 25–45 minutes.
              </p>
              <p className="mt-4 text-sm font-bold text-slate-900">{defaultHours}</p>
            </div>
          </div>
        </section>

        {/* Philadelphia Store Locations */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
                Our Philadelphia Store Locations ({branches.length})
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Walk in for a free diagnostic check and written 90-day warranty on parts and labor.
              </p>
            </div>
            <Link
              href="/locations"
              className="text-sm font-semibold text-[#009691] hover:underline inline-flex items-center gap-1"
            >
              View store finder <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {branches.map((branch, idx) => {
              const mapInfo = mapStores[idx];
              const branchPhone = branch.phone || supportPhone;
              const mapsHref =
                mapInfo?.gmbUrl ||
                `https://maps.google.com/?q=${encodeURIComponent(
                  `${branch.address}, ${branch.cityStateZip}`
                )}`;
              return (
                <div
                  key={branch.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#009691]">
                        {branch.type || "Repair Center"}
                      </span>
                      {mapInfo?.gmbRating ? (
                        <span className="text-xs font-semibold text-slate-600">
                          {mapInfo.gmbRating.toFixed(1)}★ ({mapInfo.gmbReviewsCount} reviews)
                        </span>
                      ) : null}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mt-1">{branch.name}</h3>
                    <div className="mt-4 space-y-2 text-sm text-slate-700">
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-[#009691] shrink-0 mt-0.5" />
                        <span>
                          {branch.address}, {branch.cityStateZip}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-[#009691] shrink-0" />
                        <a
                          href={`tel:${branchPhone.replace(/[^+\d]/g, "")}`}
                          className="hover:underline font-medium"
                        >
                          {branchPhone}
                        </a>
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-[#009691] shrink-0" />
                        <span>{branch.businessHours || defaultHours}</span>
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-3">
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      Get Directions
                    </a>
                    <Link
                      href="/schedule-repair"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors"
                    >
                      Book Walk-In
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 bg-teal-50/70 border border-teal-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-[#009691] shrink-0" />
              <p className="text-sm text-slate-800">
                <strong>90-Day Warranty Included:</strong> Every screen, battery, and micro-soldering repair is backed by our written parts & labor guarantee.
              </p>
            </div>
            <Link
              href="/warranty"
              className="text-xs font-bold text-[#009691] hover:underline whitespace-nowrap"
            >
              Read Warranty Policy →
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
