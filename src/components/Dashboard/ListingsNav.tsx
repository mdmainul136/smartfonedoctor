"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useListings } from "@/lib/listingsContext";
import { useStoreContext } from "@/lib/storeContext";

export const LISTINGS_SUB_LINKS = [
  { label: "All listings", href: "/admin/listings" },
  { label: "Claim & add", href: "/admin/listings/catalog" },
  { label: "API sync", href: "/admin/listings/api-sync" },
] as const;

/**
 * Tabs shared by the three directory-listing screens. Same underline style as
 * the Reviews tabs; each count says one thing (no "+14" next to "11 unclaimed").
 */
export default function ListingsNav() {
  const pathname = usePathname();
  const { directories } = useListings();
  const { selectedStoreId } = useStoreContext();

  const toClaim = directories.filter(
    (d) => d.stores[selectedStoreId]?.status === "Missing"
  ).length;

  const tabs = [
    { label: "All listings", href: "/admin/listings", count: directories.length },
    { label: "Claim & add", href: "/admin/listings/catalog", count: toClaim },
    { label: "API sync", href: "/admin/listings/api-sync", count: 0 },
  ];

  return (
    <nav
      aria-label="Directory listings sections"
      className="flex items-center gap-6 border-b border-[#e5e7eb] overflow-x-auto overflow-y-hidden no-scrollbar"
    >
      {tabs.map((tab) => {
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`py-2 text-[13px] border-b-2 -mb-px transition-colors flex items-center gap-1.5 whitespace-nowrap ${
              active
                ? "border-[#111111] text-[#111111] font-semibold"
                : "border-transparent text-[#5f6368] hover:text-[#111111]"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count > 0 && (
              <span className="text-[11px] px-1.5 rounded-full bg-[#f3f4f6] text-[#5f6368] tabular-nums">
                {tab.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
