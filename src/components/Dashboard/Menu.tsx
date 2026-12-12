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

  // Top-level sidebar sections: keep "Store" and the active section open by default.
  const activeSection =
    menuItems.find((sec) =>
      sec.items.some(
        (it) =>
          pathname === it.href ||
          it.children?.some((c) => pathname === c.href)
      )
    )?.title ?? "Store";

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    Store: true,
    [activeSection]: true,
  });

  useEffect(() => {
    setOpenSections((prev) => ({ ...prev, [activeSection]: true }));
  }, [activeSection]);

  const toggleSection = (title: string) => {
    setOpenSections((prev) => ({ ...prev, [title]: !prev[title] }));
  };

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
    <nav aria-label="Main navigation" className="mt-3 flex flex-col gap-2">
      {menuItems.map((section) => {
        const sectionOpen = openSections[section.title] ?? false;
        return (
          <div className="flex flex-col gap-0.5" key={section.title}>
            <button
              type="button"
              onClick={() => toggleSection(section.title)}
              aria-expanded={sectionOpen}
              className="hidden lg:flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#94a3b8] hover:text-[#475569] transition-colors cursor-pointer"
            >
              <span>{section.title}</span>
              <ChevronDown
                className={`w-3 h-3 transition-transform ${sectionOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>

            <div className={`${sectionOpen ? "flex" : "flex lg:hidden"} flex-col gap-0.5`}>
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
                    className={`h-[30px] flex items-center justify-center lg:justify-start gap-2 px-2 rounded-[5px] text-[12.5px] transition-colors ${
                      isActive
                        ? "bg-[#f0fdfa] text-[#0f172a] font-semibold border-l-2 border-[#009691] rounded-l-none"
                        : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? "text-[#009691]" : "text-[#64748b]"
                      }`}
                      strokeWidth={1.75}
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
                    className={`lg:hidden h-[30px] flex items-center justify-center px-2 rounded-[5px] transition-colors ${
                      groupActive
                        ? "bg-[#f0fdfa] text-[#009691]"
                        : "text-[#475569] hover:bg-[#f1f5f9]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  </Link>

                  {/* Expandable button for lg+ */}
                  <button
                    type="button"
                    onClick={() => toggleGroup(item.label)}
                    aria-expanded={isOpen}
                    className={`hidden lg:flex h-[30px] items-center gap-2 px-2 rounded-[5px] text-[12.5px] transition-colors text-left cursor-pointer ${
                      groupActive
                        ? "text-[#0f172a] font-semibold"
                        : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        groupActive ? "text-[#009691]" : "text-[#64748b]"
                      }`}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="flex-1 truncate">{item.label}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#94a3b8] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {isOpen && (
                    <ul className="hidden lg:flex flex-col ml-[15px] pl-2 border-l border-[#e2e8f0] mt-0.5 mb-1 gap-0.5">
                      {item.children.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              prefetch={canPrefetch(child.href) ? undefined : false}
                              aria-current={childActive ? "page" : undefined}
                              className={`h-[27px] flex items-center px-2 rounded-[4px] text-[12px] transition-colors ${
                                childActive
                                  ? "bg-[#f0fdfa] text-[#0f766e] font-semibold"
                                  : "text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9]"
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
          </div>
        );
      })}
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
      className={`h-[30px] flex items-center justify-center lg:justify-start gap-2 px-2 rounded-[5px] text-[12.5px] transition-colors ${
        isActive
          ? "bg-[#f0fdfa] text-[#0f172a] font-semibold border-l-2 border-[#009691] rounded-l-none"
          : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
      }`}
    >
      <Settings className={`w-3.5 h-3.5 shrink-0 ${isActive ? "text-[#009691]" : "text-[#64748b]"}`} strokeWidth={1.75} aria-hidden="true" />
      <span className="hidden lg:block">Settings</span>
    </Link>
  );
}

export default Menu;
