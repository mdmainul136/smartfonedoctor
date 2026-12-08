"use client";

import { useState, useEffect } from "react";
import { role } from "@/lib/data";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutTemplate,
  LifeBuoy,
  CircleDollarSign,
  LayoutDashboard,
  CalendarCheck,
  Wrench,
  MapPin,
  Sparkles,
  Star,
  FileText,
  Image as ImageIcon,
  Layers,
  FolderTree,
  Tag,
  Smartphone,
  BookOpen,
  Settings,
  ChevronDown,
  Columns3,
  LucideIcon,
  FileCode2,
  Menu as MenuIcon,
  List,
} from "lucide-react";
import { LOCAL_SEO_LINKS } from "./LocalSeoNav";
import { LISTINGS_SUB_LINKS } from "./ListingsNav";

type MenuLink = {
  icon: LucideIcon;
  label: string;
  href: string;
  visible: string[];
  children?: readonly { label: string; href: string }[];
};

const ALL = ["admin", "teacher"];
const ADMIN = ["admin"];

const menuItems: { title: string; items: MenuLink[] }[] = [
  {
    title: "Store",
    items: [
      { icon: LayoutDashboard, label: "Overview", href: "/admin", visible: ALL },
      { icon: CalendarCheck, label: "Leads & bookings", href: "/admin/leads", visible: ALL },
      { icon: Star, label: "Reviews", href: "/admin/reviews", visible: ALL },
    ],
  },
  {
    title: "Website",
    items: [
      { icon: FileText, label: "Pages", href: "/admin/pages", visible: ADMIN },
      { icon: BookOpen, label: "Blog & guides", href: "/admin/blog", visible: ADMIN },
      { icon: ImageIcon, label: "Media", href: "/admin/media", visible: ADMIN },
      { icon: LayoutTemplate, label: "Theme builder", href: "/admin/theme-builder", visible: ADMIN },
      { icon: MenuIcon, label: "Navigation", href: "/admin/navigation", visible: ADMIN },
      { icon: Layers, label: "Mega menu", href: "/admin/mega-menu", visible: ADMIN },
      { icon: Columns3, label: "Footer", href: "/admin/footer", visible: ADMIN },
    ],
  },
  {
    title: "Repair catalog",
    items: [
      { icon: FolderTree, label: "Categories", href: "/admin/categories", visible: ADMIN },
      { icon: Tag, label: "Brands", href: "/admin/brands", visible: ADMIN },
      { icon: Smartphone, label: "Device models", href: "/admin/device-models", visible: ADMIN },
      { icon: Wrench, label: "Issue types", href: "/admin/issue-types", visible: ADMIN },
      { icon: CircleDollarSign, label: "Repairs & prices", href: "/admin/repair-types", visible: ADMIN },
      { icon: LifeBuoy, label: "Common issues", href: "/admin/common-issues", visible: ADMIN },
    ],
  },
  {
    title: "Growth",
    items: [
      {
        icon: MapPin,
        label: "Google Business",
        href: "/admin/local-seo",
        visible: ALL,
        children: LOCAL_SEO_LINKS,
      },
      {
        icon: List,
        label: "Directory listings",
        href: "/admin/listings",
        visible: ALL,
        children: LISTINGS_SUB_LINKS,
      },
      { icon: Sparkles, label: "AI search visibility", href: "/admin/listings/ai-visibility", visible: ALL },
      { icon: FileCode2, label: "SEO & schema", href: "/admin/seo", visible: ADMIN },
    ],
  },
];

// Prefetching a link sends a GET to its route. /logout signs the admin out on
// GET, so it must never be prefetched; every other menu page should be, so
// clicks feel instant even when the admin is far from the server.
const NO_PREFETCH = new Set(["/logout"]);
const canPrefetch = (href: string) => !NO_PREFETCH.has(href);

const Menu = () => {
  const pathname = usePathname();
  const inListings = LISTINGS_SUB_LINKS.some((l) => pathname === l.href);
  const inLocalSeo = LOCAL_SEO_LINKS.some((l) => pathname === l.href);

  // A group starts open only when you're on one of its pages.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    "Google Business": inLocalSeo,
    "Directory listings": inListings,
  });

  useEffect(() => {
    if (inListings) {
      setOpenGroups((prev) => ({ ...prev, "Directory listings": true }));
    } else if (inLocalSeo) {
      setOpenGroups((prev) => ({ ...prev, "Google Business": true }));
    }
  }, [inListings, inLocalSeo]);

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <nav aria-label="Main navigation" className="mt-4 flex flex-col gap-4">
      {menuItems.map((section) => (
        <div className="flex flex-col gap-0.5" key={section.title}>
          <span className="hidden lg:block px-2 pb-1 text-[11px] font-medium text-[#8a8a8a]">
            {section.title}
          </span>

          {section.items
            .filter((item) => item.visible.includes(role))
            .map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              if (!item.children) {
                return (
                  <Link
                    href={item.href}
                    prefetch={canPrefetch(item.href) ? undefined : false}
                    key={item.label}
                    title={item.label}
                    aria-current={isActive ? "page" : undefined}
                    className={`h-[34px] flex items-center justify-center lg:justify-start gap-2.5 px-2 rounded-[6px] text-[13px] transition-colors ${
                      isActive
                        ? "bg-[#eeeeee] text-[#111111] font-medium"
                        : "text-[#5f6368] hover:bg-[#eeeeee]/60 hover:text-[#111111]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-[#111111]" : "text-[#6b6b6b]"
                      }`}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="hidden lg:block truncate">{item.label}</span>
                  </Link>
                );
              }

              const groupActive = item.children.some((c) => pathname === c.href);
              const isOpen = !!openGroups[item.label];

              return (
                <div key={item.label} className="flex flex-col">
                  {/* Collapsed rail link for <lg */}
                  <Link
                    href={item.href}
                    prefetch={canPrefetch(item.href) ? undefined : false}
                    title={item.label}
                    aria-label={item.label}
                    className={`lg:hidden h-[34px] flex items-center justify-center px-2 rounded-[6px] transition-colors ${
                      groupActive
                        ? "bg-[#eeeeee] text-[#111111]"
                        : "text-[#5f6368] hover:bg-[#eeeeee]/60"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  </Link>

                  {/* Expandable button for lg+ */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.label)}
                    aria-expanded={isOpen}
                    className={`hidden lg:flex h-[34px] items-center gap-2.5 px-2 rounded-[6px] text-[13px] transition-colors text-left cursor-pointer ${
                      groupActive
                        ? "text-[#111111] font-medium"
                        : "text-[#5f6368] hover:bg-[#eeeeee]/60 hover:text-[#111111]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        groupActive ? "text-[#111111]" : "text-[#6b6b6b]"
                      }`}
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6b6b6b] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <ul className="hidden lg:flex flex-col ml-[17px] pl-2.5 border-l border-[#e5e7eb] mt-0.5 mb-1 gap-0.5">
                      {item.children.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              prefetch={canPrefetch(child.href) ? undefined : false}
                              aria-current={childActive ? "page" : undefined}
                              className={`h-[30px] flex items-center px-2 rounded-[5px] text-[13px] transition-colors ${
                                childActive
                                  ? "bg-[#eeeeee] text-[#111111] font-medium"
                                  : "text-[#5f6368] hover:text-[#111111] hover:bg-[#eeeeee]/50"
                              }`}
                            >
                              <span className="truncate">{child.label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
        </div>
      ))}
    </nav>
  );
};

/** Pinned to the bottom of the sidebar. Profile and sign out live in the top bar's account menu. */
export function MenuFooter() {
  const pathname = usePathname();
  const isActive = pathname === "/settings";
  return (
    <Link
      href="/settings"
      title="Settings"
      aria-current={isActive ? "page" : undefined}
      className={`h-[34px] flex items-center justify-center lg:justify-start gap-2.5 px-2 rounded-[6px] text-[13px] transition-colors ${
        isActive
          ? "bg-[#eeeeee] text-[#111111] font-medium"
          : "text-[#5f6368] hover:bg-[#eeeeee]/60 hover:text-[#111111]"
      }`}
    >
      <Settings className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
      <span className="hidden lg:block">Settings</span>
    </Link>
  );
}

export default Menu;
