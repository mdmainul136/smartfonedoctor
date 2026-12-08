import React from "react";
import { brandTitle } from "@/lib/seoTitle";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getAllServicesCMS, getServiceCMS } from "@/data/servicesData";
import { buildDeviceModelCMS, resolveDevice } from "@/lib/pSeoEngine";
import { getRepairCatalog } from "@/lib/repairCatalog";
import ServiceDetailClient from "./ServiceDetailClient";
import Footer from "@/components/layout/Footer";
import CMSSectionRenderer from "@/components/site/CMSSectionRenderer";
import { RouteDataProvider } from "@/components/site/RouteDataContext";
import { pickLayout } from "@/lib/pickLayout";
import { buildSocialMetadata } from "@/lib/seoSocial";


interface PageProps {
  params: Promise<{
    category: string;
    serviceId: string;
  }>;
}

// Built without a database (docker build can't reach it), so refresh from the
// live DB at runtime instead of serving build-time fallback data forever.
export const revalidate = 3600;

export async function generateStaticParams() {
  const allServices = getAllServicesCMS();
  const staticParams = allServices.map((svc) => ({
    category: svc.categoryId,
    serviceId: svc.serviceId,
  }));

  // Also include top dynamic devices
  const { devices } = await getRepairCatalog();
  const deviceParams = devices.map((d) => ({
    category: d.category,
    serviceId: d.slug,
  }));

  return [...staticParams, ...deviceParams];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category, serviceId } = await params;
  const service = getServiceCMS(category, serviceId) || buildDeviceModelCMS(category, serviceId, await getRepairCatalog());

  if (!service) {
    return {
      title: brandTitle("Service Not Found | SmartFoneDoctor"),
      robots: { index: false, follow: false },
    };
  }

  const keywords = Array.from(
    new Set([service.seo.focusKeyword, ...(service.seo.keywords ?? [])].map((k) => k?.trim()).filter(Boolean) as string[])
  );

  const ogTitle =
    service.seo.title?.trim() || `${service.serviceName} | SmartFoneDoctor Philadelphia`;
  const canonical = service.seo.canonicalUrl?.trim() || `/repairs/${category}/${serviceId}`;

  return {
    title: brandTitle(service.seo.title),
    description: service.seo.description,
    keywords,
    alternates: {
      canonical,
    },
    ...buildSocialMetadata({
      title: ogTitle,
      description: service.seo.description,
      url: canonical,
      image: service.heroImage,
      imageAlt: service.serviceName,
      type: "website",
    }),
  };
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { category, serviceId } = await params;
  const catalog = await getRepairCatalog();
  const service =
    getServiceCMS(category, serviceId) || buildDeviceModelCMS(category, serviceId, catalog);

  if (!service) {
    const matchedDevice = resolveDevice(serviceId, catalog);
    if (matchedDevice) {
      permanentRedirect(`/repairs/${matchedDevice.category}/${matchedDevice.slug}`);
    }
    notFound();
  }

  // Layout from Admin > Pages > Templates > "Template: Device page" (or this URL's own page).
  const layout = await pickLayout(`/repairs/${category}/${serviceId}`, "repair-device");
  if (!layout) return <ServiceDetailClient service={service} />;
  return (
    <>
      <RouteDataProvider value={{ type: "repair-device", data: { service } }}>
        <CMSSectionRenderer slug={layout.page.slug} initialPage={layout.page} />
      </RouteDataProvider>
      <Footer />
    </>
  );
}
