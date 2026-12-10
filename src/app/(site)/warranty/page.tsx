import React from "react";
import type { Metadata } from "next";
import Footer from "@/components/layout/Footer";
import CMSSectionRenderer from "@/components/site/CMSSectionRenderer";
import { getCmsPage } from "@/actions/cmsPages";
import { brandTitle } from "@/lib/seoTitle";
import { WarrantySection } from "@/components/site/WarrantySection";
import { withCmsMetadata } from "@/lib/cmsMetadata";

export async function generateMetadata(): Promise<Metadata> {
  return withCmsMetadata("warranty", {
    title: brandTitle("90-Day Repair Warranty"),
    alternates: { canonical: "/warranty" },
  });
}

export default async function WarrantyPage() {
  const cmsPage = await getCmsPage("warranty");

  return (
    <main className="bg-[#FAF8F5] min-h-screen text-[#111827]">
      <CMSSectionRenderer slug="warranty" initialPage={cmsPage}>
        {/* Built-in version; the page's builder layout (Warranty page section) replaces it. */}
        <WarrantySection />
      </CMSSectionRenderer>
      <Footer />
    </main>
  );
}
