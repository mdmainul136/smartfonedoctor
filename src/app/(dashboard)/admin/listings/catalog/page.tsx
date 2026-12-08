"use client";

import { useState, useMemo } from "react";
import { useStoreContext } from "@/lib/storeContext";
import {
  useListings,
  CATALOG_DIRECTORIES,
  CatalogDirectoryItem,
  DirectoryTier,
  SyncMode,
} from "@/lib/listingsContext";
import ListingsNav from "@/components/Dashboard/ListingsNav";
import {
  Plus,
  Check,
  ExternalLink,
  Copy,
  Search,
  X,
} from "lucide-react";

export default function ListingsCatalogPage() {
  const { stores, selectedStoreId, setSelectedStoreId, selectedStore } =
    useStoreContext();
  const {
    directories,
    updateStoreEntry,
    addFromCatalog,
    addCustomDirectory,
  } = useListings();

  const storeShortName = selectedStore.name.replace("SmartFoneDoctor - ", "");

  const [tierFilter, setTierFilter] = useState<"All" | DirectoryTier>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedNap, setCopiedNap] = useState(false);

  // Custom directory modal state
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [customCategory, setCustomCategory] = useState("Citation directory");
  const [customSyncMode, setCustomSyncMode] = useState<SyncMode>("Manual Claim");
  const [customPortalUrl, setCustomPortalUrl] = useState("");

  const missingInActiveList = useMemo(() => {
    return directories.filter(
      (d) => d.stores[selectedStoreId]?.status === "Missing"
    );
  }, [directories, selectedStoreId]);

  const filteredCatalog = useMemo(() => {
    return CATALOG_DIRECTORIES.filter((item) => {
      if (tierFilter !== "All" && item.tier !== tierFilter) return false;
      if (
        searchQuery.trim() &&
        !item.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.category.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !item.domain.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [tierFilter, searchQuery]);

  const copyStoreNap = () => {
    const block = `Business Name: Smart Fone Doctor\nAddress: ${selectedStore.address}, ${selectedStore.cityStateZip}\nPhone: ${selectedStore.phone}\nHours: ${selectedStore.businessHours}\nWebsite: https://smartfonedoctor.com`;
    navigator.clipboard?.writeText(block);
    setCopiedNap(true);
    setTimeout(() => setCopiedNap(false), 1800);
  };

  const handleAddCatalogItem = (
    item: CatalogDirectoryItem,
    markSynced: boolean
  ) => {
    addFromCatalog(item, [1, 2, 3], markSynced ? "Synced" : "Missing");
  };

  const handleQuickClaimActive = (dirId: string, portalUrl: string) => {
    const stamp = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    copyStoreNap();
    updateStoreEntry(dirId, selectedStoreId, {
      status: "Synced",
      napMatch: 100,
      rating: null,
      url: portalUrl,
      lastSynced: `Manual claim (${stamp})`,
      issue: undefined,
    });
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    const cleanDomain =
      customDomain.trim() ||
      customName.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com";
    const portal = customPortalUrl.trim() || `https://${cleanDomain}`;

    addCustomDirectory({
      id: `custom-${Date.now()}`,
      name: customName.trim(),
      domain: cleanDomain,
      category: customCategory.trim() || "Local directory",
      tier: "Tier 2 (Major Citations)",
      authority: 75,
      syncMode: customSyncMode,
      claimPortalUrl: portal,
      stores: {
        1: {
          status: "Missing",
          napMatch: 0,
          rating: null,
          url: "",
          lastSynced: "Today",
          issue: "Added manually — ready to submit NAP",
        },
        2: {
          status: "Missing",
          napMatch: 0,
          rating: null,
          url: "",
          lastSynced: "Today",
          issue: "Added manually — ready to submit NAP",
        },
        3: {
          status: "Missing",
          napMatch: 0,
          rating: null,
          url: "",
          lastSynced: "Today",
          issue: "Added manually — ready to submit NAP",
        },
      },
    });

    setCustomName("");
    setCustomDomain("");
    setCustomPortalUrl("");
    setShowCustomModal(false);
  };

  // Claim the highest-authority directories first: they carry the most weight
  // with Google and the AI assistants that read these listings.
  const claimQueue = [...missingInActiveList].sort((a, b) => b.authority - a.authority);
  const nextUp = claimQueue[0];
  const claimedCount = directories.filter(
    (d) => d.stores[selectedStoreId]?.status === "Synced"
  ).length;

  // Generic "not synced" notes repeat on every row; only show notes that say something specific.
  const specificIssue = (issue?: string) =>
    issue && !/^(not yet synced|added from catalog)/i.test(issue.trim()) ? issue : null;

  const btnPrimary =
    "h-[30px] px-3 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer";
  const btnSecondary =
    "h-[30px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-[#f9fafb] text-[12px] font-medium text-[#111111] inline-flex items-center gap-1.5 transition-colors cursor-pointer";
  const inputClass =
    "w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] bg-white text-[13px] focus:outline-none focus:border-[#111111]";

  return (
    <div className="flex-1 min-w-0 w-full px-4 sm:px-6 py-5 flex flex-col gap-5 overflow-x-hidden">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#111111] tracking-tight">
              Directory listings
              <span className="ml-2 text-[12px] font-normal text-[#5f6368]">· {storeShortName}</span>
            </h1>
            <p className="text-[13px] text-[#5f6368] mt-0.5">
              Claim the listings you&apos;re missing, starting with the ones that matter most.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={copyStoreNap} className={btnSecondary}>
              {copiedNap ? (
                <Check className="w-3.5 h-3.5 text-[#15803d]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
              )}
              <span>{copiedNap ? "Copied" : "Copy store info"}</span>
            </button>
            <button type="button" onClick={() => setShowCustomModal(true)} className={btnPrimary}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add directory</span>
            </button>
          </div>
        </div>
        <ListingsNav />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "To claim", value: missingInActiveList.length, sub: `for ${storeShortName}` },
          { label: "Claimed", value: claimedCount, sub: `of ${directories.length} tracked` },
          {
            label: "Not tracked yet",
            value: CATALOG_DIRECTORIES.filter((c) => !directories.some((d) => d.id === c.id)).length,
            sub: "in the catalog below",
          },
          {
            label: "Highest-value gap",
            value: nextUp ? `DA ${nextUp.authority}` : "None",
            sub: nextUp ? nextUp.name : "Everything tracked is claimed",
          },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#e8e8e8] rounded-[8px] p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[#5f6368]">{card.label}</span>
            <span className="text-[24px] font-semibold text-[#111111] tabular-nums leading-none">{card.value}</span>
            <span className="text-[11px] text-[#5f6368] truncate">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* Next up: one clear action instead of a wall of identical rows */}
      {nextUp && (
        <section
          aria-label="Next listing to claim"
          className="bg-white border border-[#e8e8e8] rounded-[8px] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#5f6368] uppercase tracking-wide">Next up</p>
            <p className="mt-1 text-[15px] font-semibold text-[#111111]">
              Claim {nextUp.name}
              <span className="ml-2 text-[12px] font-normal text-[#5f6368]">
                {nextUp.domain} · DA {nextUp.authority}
              </span>
            </p>
            <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#5f6368]">
              <li>1. Open the portal (store info is copied for you)</li>
              <li>2. Paste name, address, phone and hours</li>
              <li>3. Come back and mark it claimed</li>
            </ol>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={nextUp.claimPortalUrl}
              target="_blank"
              rel="noreferrer"
              onClick={copyStoreNap}
              className={btnSecondary}
            >
              <span>Open portal</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => handleQuickClaimActive(nextUp.id, nextUp.claimPortalUrl)}
              className={btnPrimary}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark claimed</span>
            </button>
          </div>
        </section>
      )}

      <section aria-label="Listings to claim" className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-[14px] font-semibold text-[#111111]">
            To claim
            <span className="ml-1.5 text-[12px] font-normal text-[#5f6368] tabular-nums">
              {claimQueue.length}
            </span>
          </h2>
          <span className="text-[12px] text-[#5f6368]">Highest authority first</span>
        </div>

        {claimQueue.length === 0 ? (
          <div className="px-4 py-8 text-center text-[13px] text-[#5f6368]">
            Every tracked directory is claimed for {storeShortName}. Add more from the catalog below.
          </div>
        ) : (
          <ul className="divide-y divide-[#f2f2f2]">
            {claimQueue.map((dir, i) => {
              const note = specificIssue(dir.stores[selectedStoreId]?.issue);
              return (
                <li
                  key={dir.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors"
                >
                  <div className="min-w-0 flex items-start gap-3">
                    <span className="w-5 text-[12px] text-[#9ca3af] tabular-nums pt-px">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-[#111111]">{dir.name}</p>
                      <p className="text-[12px] text-[#5f6368] truncate">
                        {dir.domain} · DA {dir.authority} · {dir.syncMode}
                      </p>
                      {note && <p className="text-[12px] text-[#b45309] mt-0.5">{note}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                    <a
                      href={dir.claimPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={copyStoreNap}
                      className={btnSecondary}
                    >
                      <span>Open portal</span>
                      <ExternalLink className="w-3 h-3 text-[#5f6368]" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleQuickClaimActive(dir.id, dir.claimPortalUrl)}
                      className={btnSecondary}
                    >
                      Mark claimed
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section aria-label="Directory catalog" className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[14px] font-semibold text-[#111111]">
              Catalog
              <span className="ml-1.5 text-[12px] font-normal text-[#5f6368] tabular-nums">
                {filteredCatalog.length}
              </span>
            </h2>
            <p className="text-[12px] text-[#5f6368]">Well-known US directories you can start tracking</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search BBB, Foursquare, Angi…"
                aria-label="Search catalog"
                className="h-[30px] w-52 pl-8 pr-2.5 rounded-[6px] border border-[#d1d5db] bg-white text-[12px] focus:outline-none focus:border-[#111111]"
              />
            </div>
            <select
              aria-label="Filter by tier"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as "All" | DirectoryTier)}
              className="h-[30px] px-2 rounded-[6px] border border-[#d1d5db] bg-white text-[12px] focus:outline-none focus:border-[#111111] cursor-pointer"
            >
              <option value="All">All tiers</option>
              <option value="Tier 1 (Core Maps & Reviews)">Tier 1 · Maps &amp; reviews</option>
              <option value="Tier 2 (Major Citations)">Tier 2 · Major citations</option>
              <option value="Tier 3 (Local & Niche)">Tier 3 · Local &amp; niche</option>
            </select>
          </div>
        </div>

        <ul className="divide-y divide-[#f2f2f2]">
          {filteredCatalog.length === 0 && (
            <li className="px-4 py-8 text-center text-[13px] text-[#5f6368]">No directories match.</li>
          )}
          {filteredCatalog.map((item) => {
            const alreadyAdded = directories.some((d) => d.id === item.id);
            return (
              <li
                key={item.id}
                className="px-4 py-3 grid grid-cols-1 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_auto] gap-x-6 gap-y-2 items-center hover:bg-[#fafafa] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#111111] truncate">{item.name}</p>
                  <p className="text-[12px] text-[#5f6368] truncate">
                    {item.domain} · DA {item.authority} · {item.category}
                  </p>
                </div>
                <p className="text-[12px] text-[#5f6368] line-clamp-2" title={item.description}>
                  {item.description}
                </p>
                <div className="flex items-center gap-2 lg:justify-end">
                  {alreadyAdded ? (
                    <span className="text-[12px] text-[#15803d] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      Tracking
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAddCatalogItem(item, false)}
                        title="Track it and add it to the claim list"
                        className={btnSecondary}
                      >
                        <Plus className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                        Track
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddCatalogItem(item, true)}
                        title="You already have a listing there: track it as claimed"
                        className="h-[30px] px-2.5 rounded-[6px] text-[12px] text-[#5f6368] hover:text-[#111111] hover:bg-[#f3f4f6] cursor-pointer"
                      >
                        Already listed
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {showCustomModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="custom-dir-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={(e) => e.target === e.currentTarget && setShowCustomModal(false)}
        >
          <div className="bg-white border border-[#e5e7eb] rounded-[10px] shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-[#f2f2f2] flex items-start justify-between gap-3">
              <div>
                <h2 id="custom-dir-title" className="text-[15px] font-semibold text-[#111111]">
                  Add a directory
                </h2>
                <p className="text-[12px] text-[#5f6368] mt-0.5">Tracked for all three locations</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                aria-label="Close"
                className="p-1 rounded-[6px] text-[#5f6368] hover:bg-[#f3f4f6] cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddCustomSubmit} className="p-5 flex flex-col gap-3.5">
              <div>
                <label htmlFor="cd-name" className="block text-[12px] font-medium text-[#111111] mb-1">
                  Name
                </label>
                <input
                  id="cd-name"
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. RepairPal"
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cd-domain" className="block text-[12px] font-medium text-[#111111] mb-1">
                    Domain
                  </label>
                  <input
                    id="cd-domain"
                    type="text"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder="repairpal.com"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="cd-category" className="block text-[12px] font-medium text-[#111111] mb-1">
                    Category
                  </label>
                  <input
                    id="cd-category"
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="cd-mode" className="block text-[12px] font-medium text-[#111111] mb-1">
                  How it&apos;s kept up to date
                </label>
                <select
                  id="cd-mode"
                  value={customSyncMode}
                  onChange={(e) => setCustomSyncMode(e.target.value as SyncMode)}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="Manual Claim">Manually</option>
                  <option value="DataForSEO Audit">DataForSEO audit</option>
                  <option value="Official API">Official API</option>
                  <option value="Google Auto-Sync">Google auto-sync</option>
                </select>
              </div>
              <div>
                <label htmlFor="cd-portal" className="block text-[12px] font-medium text-[#111111] mb-1">
                  Claim page URL
                </label>
                <input
                  id="cd-portal"
                  type="url"
                  value={customPortalUrl}
                  onChange={(e) => setCustomPortalUrl(e.target.value)}
                  placeholder="https://"
                  className={inputClass}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCustomModal(false)} className={btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={btnPrimary}>
                  Add directory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
