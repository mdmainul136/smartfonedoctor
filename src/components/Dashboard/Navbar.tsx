"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect, useCallback } from "react";
import { useStoreContext } from "@/lib/storeContext";
import {
  ChevronDown,
  Check,
  MapPin,
  Layers,
  ExternalLink,
  User,
  LogOut,
  Search,
} from "lucide-react";

const QUICK_ROUTES = [
  { label: "Overview", href: "/admin" },
  { label: "Leads & Bookings", href: "/admin/leads" },
  { label: "Reviews", href: "/admin/reviews" },
  { label: "Pages", href: "/admin/pages" },
  { label: "Blog & Guides", href: "/admin/blog" },
  { label: "Media Library", href: "/admin/media" },
  { label: "Device Models & Pricing", href: "/admin/device-models" },
  { label: "Repairs & Prices", href: "/admin/repair-types" },
  { label: "Issue Types", href: "/admin/issue-types" },
  { label: "SEO & Schema", href: "/admin/seo" },
  { label: "Google Business", href: "/admin/local-seo" },
  { label: "Settings & Branches", href: "/settings" },
];

export type NavbarAdminInfo = {
  name: string;
  email: string;
  avatarUrl?: string | null;
};

function getInitials(name?: string | null): string {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "AD";
}

/** Closes a popover on outside click or Escape, returning focus to its trigger. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      triggerRef.current?.focus();
    }
  }, []);

  return { open, setOpen, rootRef, triggerRef, onKeyDown };
}

const menuItemClass =
  "w-full h-[32px] px-2.5 rounded-[6px] flex items-center gap-2.5 text-[13px] text-[#111111] hover:bg-[#f3f4f6] transition-colors cursor-pointer";

const Navbar = ({ initialAdmin = null }: { initialAdmin?: NavbarAdminInfo | null }) => {
  const { stores, selectedStoreId, selectedStore, isAllStores, setSelectedStoreId, setIsAllStores } =
    useStoreContext();
  const [overrideAdmin, setOverrideAdmin] = useState<NavbarAdminInfo | null>(null);
  const router = useRouter();
  const storeMenu = usePopover();
  const accountMenu = usePopover();
  const jumpMenu = usePopover();
  const [jumpQuery, setJumpQuery] = useState("");

  // The profile page broadcasts name/avatar edits so the bar updates without a reload.
  useEffect(() => {
    const onProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<NavbarAdminInfo>).detail;
      if (detail?.name) setOverrideAdmin(detail);
    };
    window.addEventListener("sfd-admin-profile-updated", onProfileUpdated);
    return () => window.removeEventListener("sfd-admin-profile-updated", onProfileUpdated);
  }, []);

  const admin =
    overrideAdmin && (!initialAdmin || overrideAdmin.email === initialAdmin.email)
      ? overrideAdmin
      : initialAdmin;
  const displayName = admin?.name?.trim() || "Admin";
  const initials = getInitials(displayName);
  const customAvatar =
    admin?.avatarUrl && admin.avatarUrl.trim() && admin.avatarUrl.trim() !== "/avatar.png"
      ? admin.avatarUrl.trim()
      : null;

  const shortName = (name?: string) => (name ?? "").replace("SmartFoneDoctor - ", "");
  const scopeLabel = isAllStores
    ? "All locations"
    : shortName(selectedStore?.name) || "Select location";

  return (
    <header className="h-[44px] shrink-0 flex items-center justify-end gap-2 px-4 sm:px-5 bg-white border-b border-[#e2e8f0] sticky top-0 z-30">
      {/* Location scope & Quick Jump */}
      <div className="mr-auto flex items-center gap-2">
        <div className="relative" ref={storeMenu.rootRef} onKeyDown={storeMenu.onKeyDown}>
          <button
            ref={storeMenu.triggerRef}
            type="button"
            onClick={() => storeMenu.setOpen(!storeMenu.open)}
            aria-haspopup="menu"
            aria-expanded={storeMenu.open}
            aria-label={`Showing ${scopeLabel}. Change location.`}
            className="h-[28px] inline-flex items-center gap-1.5 px-2.5 rounded-[5px] border border-[#e2e8f0] bg-[#f8fafc] hover:bg-[#f1f5f9] text-[12px] font-medium text-[#0f172a] transition-colors cursor-pointer"
          >
            {isAllStores ? (
              <Layers className="w-3.5 h-3.5 text-[#009691] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-[#009691] shrink-0" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span className="max-w-[150px] sm:max-w-[220px] truncate">{scopeLabel}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#64748b] transition-transform ${storeMenu.open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {storeMenu.open && (
            <div
              role="menu"
              aria-label="Locations"
              className="fixed left-16 right-3 top-12 sm:absolute sm:inset-auto sm:left-0 sm:top-9 sm:w-72 bg-white rounded-[6px] border border-[#e2e8f0] shadow-[0_4px_16px_rgba(15,23,42,0.08)] p-1.5 z-50"
            >
              <button
                type="button"
                role="menuitemradio"
                aria-checked={isAllStores}
                onClick={() => {
                  setIsAllStores(true);
                  storeMenu.setOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[4px] flex items-center justify-between gap-2 hover:bg-[#f1f5f9] transition-colors cursor-pointer"
              >
                <span className="text-[12.5px] font-medium text-[#0f172a]">All locations</span>
                {isAllStores && <Check className="w-3.5 h-3.5 text-[#009691] shrink-0" aria-hidden="true" />}
              </button>

              <div className="my-1 border-t border-[#f1f5f9]" />

              {stores.map((store) => {
                const isSelected = !isAllStores && store.id === selectedStoreId;
                return (
                  <button
                    key={store.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setSelectedStoreId(store.id);
                      storeMenu.setOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[4px] flex items-start justify-between gap-2 hover:bg-[#f1f5f9] transition-colors cursor-pointer"
                  >
                    <span className="min-w-0">
                      <span className="block text-[12.5px] font-medium text-[#0f172a] truncate">
                        {shortName(store.name)}
                      </span>
                      <span className="block text-[11px] text-[#64748b] truncate">
                        {store.address}
                      </span>
                    </span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#009691] shrink-0 mt-0.5" aria-hidden="true" />}
                  </button>
                );
              })}

              <div className="mt-1 pt-1 border-t border-[#f1f5f9]">
                <Link
                  href="/settings"
                  onClick={() => storeMenu.setOpen(false)}
                  className="h-[28px] px-2.5 rounded-[4px] flex items-center text-[12px] text-[#64748b] hover:text-[#0f172a] hover:bg-[#f1f5f9]"
                >
                  Edit locations &amp; hours
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Quick Jump Search */}
        <div className="relative hidden md:block" ref={jumpMenu.rootRef} onKeyDown={jumpMenu.onKeyDown}>
          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-[#94a3b8] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={jumpQuery}
              onFocus={() => jumpMenu.setOpen(true)}
              onChange={(e) => {
                setJumpQuery(e.target.value);
                jumpMenu.setOpen(true);
              }}
              placeholder="Jump to screen…"
              className="h-[28px] w-48 pl-8 pr-2.5 rounded-[5px] border border-[#e2e8f0] bg-[#f8fafc] text-[12px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#009691] transition-colors"
            />
          </div>
          {jumpMenu.open && (
            <div className="absolute left-0 top-9 w-64 bg-white rounded-[6px] border border-[#e2e8f0] shadow-lg p-1 z-50 max-h-64 overflow-y-auto">
              {QUICK_ROUTES.filter((r) =>
                r.label.toLowerCase().includes(jumpQuery.trim().toLowerCase())
              ).map((r) => (
                <button
                  key={r.href}
                  type="button"
                  onClick={() => {
                    jumpMenu.setOpen(false);
                    setJumpQuery("");
                    router.push(r.href);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[4px] text-[12px] text-[#334155] hover:bg-[#f0fdfa] hover:text-[#0f766e] font-medium cursor-pointer"
                >
                  {r.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <Link
        href="/"
        target="_blank"
        rel="noreferrer"
        className="h-[32px] px-2.5 rounded-[6px] hover:bg-[#eeeeee] text-[13px] text-[#5f6368] hover:text-[#111111] inline-flex items-center gap-1.5 transition-colors"
      >
        <span>View site</span>
        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
      </Link>

      {/* Account: profile and sign out live here; Settings is pinned in the sidebar */}
      <div className="relative" ref={accountMenu.rootRef} onKeyDown={accountMenu.onKeyDown}>
        <button
          ref={accountMenu.triggerRef}
          type="button"
          onClick={() => accountMenu.setOpen(!accountMenu.open)}
          aria-haspopup="menu"
          aria-expanded={accountMenu.open}
          aria-label={`Account: ${displayName}`}
          className="h-[32px] pl-1 pr-2 rounded-[6px] hover:bg-[#eeeeee] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          {customAvatar ? (
            <Image
              src={customAvatar}
              alt=""
              width={24}
              height={24}
              unoptimized
              className="w-6 h-6 rounded-full object-cover shrink-0 border border-[#e8e8e8]"
            />
          ) : (
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded-full bg-[#111111] text-white text-[10px] font-semibold flex items-center justify-center shrink-0"
            >
              {initials}
            </span>
          )}
          <span className="hidden sm:block text-[13px] text-[#111111] max-w-[160px] truncate">
            {displayName}
          </span>
          <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-[#6b6b6b]" aria-hidden="true" />
        </button>

        {accountMenu.open && (
          <div
            role="menu"
            aria-label="Account"
            className="absolute right-0 top-10 w-56 bg-white rounded-[8px] border border-[#e5e7eb] shadow-[0_4px_16px_rgba(0,0,0,0.08)] p-1.5 z-50"
          >
            <div className="px-2.5 py-2 border-b border-[#f2f2f2] mb-1">
              <p className="text-[13px] font-medium text-[#111111] truncate">{displayName}</p>
              {admin?.email && <p className="text-[12px] text-[#5f6368] truncate">{admin.email}</p>}
            </div>
            <Link href="/profile" role="menuitem" onClick={() => accountMenu.setOpen(false)} className={menuItemClass}>
              <User className="w-4 h-4 text-[#5f6368]" strokeWidth={1.6} aria-hidden="true" />
              Profile
            </Link>
            <div className="my-1 border-t border-[#f2f2f2]" />
            {/* Plain <a>: /logout signs out on GET, so it must never be prefetched */}
            <a href="/logout" role="menuitem" className={menuItemClass}>
              <LogOut className="w-4 h-4 text-[#5f6368]" strokeWidth={1.6} aria-hidden="true" />
              Sign out
            </a>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
