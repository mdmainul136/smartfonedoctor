import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MapPin, Phone, Clock, ArrowRight, Star } from "lucide-react";
import { StoreLocator } from "@/components/locator/StoreLocator";
import { WiseCertification } from "@/components/home/WiseCertification";
import { FaqSection } from "@/components/home/FaqSection";
import Footer from "@/components/layout/Footer";
import { getCmsPage } from "@/actions/cmsPages";
import CMSSectionRenderer from "@/components/site/CMSSectionRenderer";
import { RouteDataProvider } from "@/components/site/RouteDataContext";
import { usableLayout } from "@/lib/pickLayout";
import { getLocationStores } from "@/lib/locationStores";
import { GEO_STORES } from "@/lib/geoPages";
import { brandTitle } from "@/lib/seoTitle";
import { withCmsMetadata } from "@/lib/cmsMetadata";
import {
  JsonLd,
  buildBreadcrumbSchema,
  buildMultiStoreSchema,
} from "@/lib/schema";

const BASE_LOCATIONS_META: Metadata = {
  title: brandTitle("Find Your Nearest SmartFoneDoctor Store | 3 Philadelphia Locations"),
  description:
    "Visit SmartFoneDoctor at 33 S 52nd St (West Philly), 4016 Lancaster Ave (University City), or 4060 Lancaster Ave. Walk-in 30-minute repairs with a 90-day warranty.",
  alternates: { canonical: "/locations" },
};

export async function generateMetadata(): Promise<Metadata> {
  return withCmsMetadata("locations", BASE_LOCATIONS_META);
}

export const revalidate = 60;

export default async function LocationsIndexPage() {
  const [cmsPage, { branches: dbBranches, mapStores }] = await Promise.all([
    getCmsPage("locations"),
    getLocationStores(),
  ]);

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Locations", url: "/locations" },
  ]);
  const multiStoreSchema = buildMultiStoreSchema(dbBranches);

  return (
    <main className="bg-[#fcfcfc] min-h-screen">
      <JsonLd data={breadcrumbSchema} />
      <JsonLd data={multiStoreSchema} />

      {/* Renders the CMS Page Editor layout for /locations ("All Store Locations") when published, otherwise built-in 3-store directory + interactive map */}
      {usableLayout(cmsPage) ? (
        <RouteDataProvider value={{ type: "locations", data: { stores: mapStores } }}>
          <CMSSectionRenderer slug={cmsPage.slug} initialPage={cmsPage} />
        </RouteDataProvider>
      ) : (
        <>
          <section className="bg-[#fcfcfc] pt-10 pb-8 px-4 sm:px-6">
            <div className="max-w-[1265px] mx-auto">
              <div className="max-w-2xl mb-8">
                <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00807A] mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00807A]" />
                  <span>3 Philadelphia Walk-In Repair Labs</span>
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] text-[#1d1c1a] leading-tight">
                  Find Your Nearest SmartFoneDoctor Store
                </h1>
                <p className="text-sm text-neutral-600 mt-2.5 leading-relaxed">
                  Walk in anytime Monday–Saturday for 30-minute smartphone, tablet, MacBook, and
                  game console repairs across West Philadelphia and University City.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {GEO_STORES.map((geo) => {
                  const live = mapStores.find((s) => s.id === geo.storeId);
                  return (
                    <article
                      key={geo.slug}
                      className="rounded-3xl bg-white border border-[#e5e5e3] p-6 flex flex-col justify-between hover:border-[#00807A]/60 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#00807A]">
                            {geo.badge}
                          </span>
                          {live?.gmbRating && (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d1c1a] bg-[#f5f4f0] px-2.5 py-0.5 rounded-full">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              {live.gmbRating.toFixed(1)}
                              {typeof live.gmbReviewsCount === "number" && (
                                <span className="text-neutral-500 font-normal">
                                  ({live.gmbReviewsCount})
                                </span>
                              )}
                            </span>
                          )}
                        </div>

                        <h2 className="text-lg font-bold text-[#1d1c1a] mb-3 leading-snug">
                          {geo.shortName}
                        </h2>

                        <div className="space-y-2 text-xs text-neutral-600 mb-5">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#00807A] shrink-0 mt-0.5" />
                            <span>
                              {geo.streetAddress}, {geo.addressLocality}, {geo.addressRegion}{" "}
                              {geo.postalCode}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-[#00807A] shrink-0" />
                            <span>{geo.hoursDisplay}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-[#00807A] shrink-0" />
                            <a href={`tel:${geo.telephoneSchema}`} className="hover:text-[#00807A]">
                              {geo.phone}
                            </a>
                          </div>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-[#f0efec] flex items-center justify-between gap-2">
                        <Link
                          href={`/locations/${geo.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00807A] hover:text-[#1d1c1a] transition-colors"
                        >
                          <span>Store Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href="/schedule-repair"
                          className="px-4 py-1.5 rounded-full bg-[#1d1c1a] hover:bg-[#00807A] text-white text-xs font-semibold transition-colors"
                        >
                          Book Repair
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          <StoreLocator
            initialStores={mapStores}
            showBreadcrumbs={false}
            isHomePage={true}
            title="Interactive Philadelphia Store Map"
            subtitle="Search by ZIP code or tap a branch pin for live directions and walk-in booking."
          />

          <WiseCertification />
          <FaqSection />
        </>
      )}

      <Footer />
    </main>
  );
}
