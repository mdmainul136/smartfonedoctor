"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FolderOpen, Lock, Upload, X } from "lucide-react";
import MediaModal from "@/components/admin/MediaModal";
import { getRepairCatalogAction, saveCatalogDevicesAction } from "@/actions/repairCatalog";
import {
  buildDeviceDefaultSeo,
  type DeviceIssuePriceOverride,
  type PSeoDevice,
  type PSeoIssue,
} from "@/lib/pSeoEngine";
import { buildDeviceModelContentHtml } from "@/lib/catalogSeoHtml";
import { CATEGORY_OPTIONS, CatalogShell, inputCls, labelCls, toSlug } from "./CatalogShell";
import CatalogSeoEditor from "./CatalogSeoEditor";
import RepairTabsEditor from "./RepairTabsEditor";
import {
  DEFAULT_WHY_CHOOSE_HEADLINE,
  DEFAULT_WHY_CHOOSE_STATS,
  DEFAULT_WHY_CHOOSE_TEXT,
  getDefaultServiceFaqs,
  getDefaultServiceFeatures,
  getDefaultServiceSpecs,
} from "@/lib/repairTabDefaults";

const CATEGORY_NAME: Record<string, string> = {
  smartphone: "Smartphone Repair",
  tablet: "Tablet Repair",
  computer: "Computer Repair",
  console: "Console Repair",
};

/** Devices of the repair catalog: each one has a page /repairs/<category>/<slug> plus one page per repair type. */
export default function DevicesEditor() {
  const [devices, setDevices] = useState<PSeoDevice[]>([]);
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [mediaFor, setMediaFor] = useState<number | null>(null);
  const [repairCounts, setRepairCounts] = useState<Record<string, number>>({});
  const [issues, setIssues] = useState<PSeoIssue[]>([]);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [csvStatus, setCsvStatus] = useState<string | null>(null);

  const parsePriceCell = (raw: string | undefined): { price: number | null; quote: boolean } => {
    const v = (raw ?? "").trim();
    if (!v) return { price: null, quote: false };
    const lower = v.toLowerCase();
    if (lower === "n/a" || lower === "x" || lower.includes("parts")) {
      return { price: null, quote: true };
    }
    const num = Number(v.replace(/[^0-9.]/g, ""));
    return Number.isFinite(num) && num > 0 ? { price: Math.round(num), quote: false } : { price: null, quote: false };
  };

  const parseAndApplyCsv = () => {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setCsvStatus("Paste CSV rows first (Model, Regular, Middle, Premium, Back Glass, Battery).");
      return;
    }

    const splitCsvLine = (line: string): string[] => {
      const cells: string[] = [];
      let cur = "";
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === "," && !inQuotes) {
          cells.push(cur.trim());
          cur = "";
        } else {
          cur += ch;
        }
      }
      cells.push(cur.trim());
      return cells;
    };

    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    let updatedCount = 0;

    setDevices((prev) =>
      prev.map((dev) => {
        const devKey = normalize(dev.name);
        const slugKey = normalize(dev.slug);
        const matchedLine = lines.find((line) => {
          const first = normalize(splitCsvLine(line)[0] ?? "");
          return first && (first === devKey || first === slugKey);
        });
        if (!matchedLine) return dev;

        const cols = splitCsvLine(matchedLine);
        const reg = parsePriceCell(cols[1]);
        const mid = parsePriceCell(cols[2]);
        const prem = parsePriceCell(cols[3]);
        const back = parsePriceCell(cols[4]);
        const batt = parsePriceCell(cols[5]);

        const nextPricing: Record<string, DeviceIssuePriceOverride> = {
          ...(dev.issuePricing ?? {}),
        };

        const screenHasAny =
          reg.price !== null || mid.price !== null || prem.price !== null || reg.quote || mid.quote || prem.quote;
        if (screenHasAny) {
          const screenAllQuote =
            reg.price === null && mid.price === null && prem.price === null && (reg.quote || mid.quote || prem.quote);
          nextPricing["screen-repair"] = screenAllQuote
            ? { callForQuote: true }
            : {
              regular: reg.price,
              middle: mid.price,
              premium: prem.price,
              callForQuote: false,
            };
        }

        if (back.price !== null || back.quote) {
          nextPricing["back-glass-repair"] = back.quote
            ? { callForQuote: true }
            : { regular: back.price, callForQuote: false };
        }

        if (batt.price !== null || batt.quote) {
          nextPricing["battery-replacement"] = batt.quote
            ? { callForQuote: true }
            : { regular: batt.price, callForQuote: false };
        }

        updatedCount++;
        return { ...dev, issuePricing: nextPricing };
      })
    );

    if (updatedCount > 0) {
      setDirty(true);
      setCsvStatus(`Updated ${updatedCount} device(s). Click Save Changes to persist.`);
      setShowCsvModal(false);
    } else {
      setCsvStatus("No device names matched column A. Check model names (e.g. iPhone 16 Pro, Galaxy S24).");
    }
  };

  useEffect(() => {
    getRepairCatalogAction().then((res) => {
      if (!res.success || !res.catalog) {
        setMessage({ kind: "error", text: res.error ?? "Could not load the catalog." });
        return;
      }
      setDevices(res.catalog.devices);
      setIssues(res.catalog.issues);
      setSavedSlugs(new Set(res.catalog.devices.map((d) => d.slug)));
      const counts: Record<string, number> = {};
      for (const i of res.catalog.issues) counts[i.category] = (counts[i.category] || 0) + 1;
      setRepairCounts(counts);
      setLoaded(true);
    });
  }, []);

  const update = (index: number, patch: Partial<PSeoDevice>) => {
    setDevices((list) => list.map((d, i) => (i === index ? { ...d, ...patch } : d)));
    setDirty(true);
    setMessage(null);
  };

  const save = async () => {
    setSaving(true);
    const res = await saveCatalogDevicesAction(devices);
    setSaving(false);
    if (res.success) {
      setDirty(false);
      setSavedSlugs(new Set(devices.map((d) => d.slug)));
      setMessage({ kind: "ok", text: "Saved. The repair pages show the changes now." });
    } else {
      setMessage({ kind: "error", text: `Not saved: ${res.error}` });
    }
  };

  if (!loaded) {
    return <div className="px-6 py-10 text-[13px] text-gray-500">{message?.text ?? "Loading devices from the database…"}</div>;
  }

  return (
    <>
      <CatalogShell<PSeoDevice>
        title="Devices"
        description="Each device has a repair page (/repairs/<category>/<device>) and one page per repair type in its category. Prices come from Repair types."
        items={devices}
        savedSlugs={savedSlugs}
        dirty={dirty}
        saving={saving}
        message={message}
        addLabel="Add device"
        onAdd={() => {
          const d: PSeoDevice = {
            slug: "",
            name: "",
            category: "smartphone",
            categoryName: CATEGORY_NAME.smartphone,
            brand: "Apple",
            brandSlug: "apple",
            image: "",
            specs: "",
            releaseYear: new Date().getFullYear(),
          };
          setDevices((list) => [...list, d]);
          setDirty(true);
          return d;
        }}
        onDelete={(index) => {
          setDevices((list) => list.filter((_, i) => i !== index));
          setDirty(true);
        }}
        onSave={save}
        viewHref={(d) => `/repairs/${d.category}/${d.slug}`}
        renderRow={(d) => (
          <>
            <span className="font-semibold text-gray-900">{d.name || "Untitled"}</span>
            <span className="text-[11px] text-gray-500 block">
              {d.brand} · {d.category}
            </span>
          </>
        )}
        renderForm={(d, index, isNew) => (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className={labelCls}>
              Name
              <input
                value={d.name}
                onChange={(e) =>
                  update(index, isNew ? { name: e.target.value, slug: toSlug(e.target.value) } : { name: e.target.value })
                }
                className={inputCls}
                placeholder="iPhone 17 Pro"
              />
            </label>
            <label className={labelCls}>
              <span className="inline-flex items-center gap-1">
                URL slug {!isNew && <Lock className="w-3 h-3 text-gray-400" />}
              </span>
              <input
                value={d.slug}
                readOnly={!isNew}
                onChange={(e) => update(index, { slug: toSlug(e.target.value) })}
                className={`${inputCls} ${isNew ? "" : "bg-gray-50 text-gray-500"}`}
              />
              <span className="font-normal text-[11px] text-gray-400">
                {isNew ? "Part of the page address. Fixed once saved." : "Fixed: changing it would break this device's live URLs."}
              </span>
            </label>
            <label className={labelCls}>
              Category
              <select
                value={d.category}
                disabled={!isNew}
                onChange={(e) =>
                  update(index, {
                    category: e.target.value as PSeoDevice["category"],
                    categoryName: CATEGORY_NAME[e.target.value],
                  })
                }
                className={`${inputCls} ${isNew ? "" : "bg-gray-50 text-gray-500"}`}
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Brand
              <input
                value={d.brand}
                onChange={(e) =>
                  update(index, { brand: e.target.value as PSeoDevice["brand"], brandSlug: toSlug(e.target.value) })
                }
                className={inputCls}
                placeholder="Apple"
              />
            </label>
            <label className={`${labelCls} sm:col-span-2`}>
              Specs line
              <input
                value={d.specs}
                onChange={(e) => update(index, { specs: e.target.value })}
                className={inputCls}
                placeholder="A19 Pro · 6.3-inch OLED · USB-C"
              />
            </label>
            <label className={labelCls}>
              Release year
              <input
                type="number"
                value={d.releaseYear}
                onChange={(e) => update(index, { releaseYear: Number(e.target.value) })}
                className={inputCls}
              />
              <span className="font-normal text-[11px] text-gray-400">2024 or newer adds $20 to repair prices.</span>
            </label>
            <div className={labelCls}>
              Photo
              <div className="flex items-start gap-3">
                <div className="relative w-20 h-20 rounded-[6px] overflow-hidden bg-gray-100 border border-[#e5e7eb] shrink-0">
                  {d.image ? <Image src={d.image} alt={d.name} fill sizes="80px" className="object-cover" unoptimized /> : null}
                </div>
                <div className="flex-1 flex flex-col gap-1.5">
                  <input
                    value={d.image}
                    onChange={(e) => update(index, { image: e.target.value })}
                    className={inputCls}
                    placeholder="https://…"
                  />
                  <button
                    type="button"
                    onClick={() => setMediaFor(index)}
                    className="self-start h-8 px-2.5 rounded-[6px] border border-[#d1d5db] text-[12px] font-semibold text-gray-700 inline-flex items-center gap-1.5 hover:bg-gray-50 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" /> Media library
                  </button>
                </div>
              </div>
            </div>
            <div className="sm:col-span-2 border border-gray-200 rounded-[8px] p-3.5 bg-gray-50/70 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-[13px] font-semibold text-gray-900">
                    Per-Repair Pricing Matrix (3-Tier / Call for Quote)
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    Overrides global base pricing for {d.name || "this device"}. Leave blank to fall back to default issue pricing.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCsvStatus(null);
                    setShowCsvModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[12px] font-medium bg-white border border-gray-300 rounded-[6px] text-gray-700 hover:bg-gray-100"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Import CSV
                </button>
              </div>
              {csvStatus && (
                <p className="text-[11px] text-blue-700 bg-blue-50 border border-blue-200 rounded px-2.5 py-1.5">
                  {csvStatus}
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full text-[12px] border-collapse">
                  <thead>
                    <tr className="text-left text-gray-500 border-b border-gray-200">
                      <th className="py-1.5 pr-2 font-medium">Repair</th>
                      <th className="py-1.5 px-1.5 font-medium">Regular ($)</th>
                      <th className="py-1.5 px-1.5 font-medium">Middle ($)</th>
                      <th className="py-1.5 px-1.5 font-medium">Premium ($)</th>
                      <th className="py-1.5 px-1.5 font-medium">Call for Quote</th>
                      <th className="py-1.5 pl-2 font-medium">Hide Page</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200/80">
                    {issues
                      .filter((iss) => iss.category === d.category)
                      .map((iss) => {
                        const ov: DeviceIssuePriceOverride = d.issuePricing?.[iss.slug] ?? {};
                        const isExcluded = (d.excludedIssues ?? []).includes(iss.slug);
                        const setOv = (patch: Partial<DeviceIssuePriceOverride>) => {
                          const next = { ...ov, ...patch };
                          const nextMap = { ...(d.issuePricing ?? {}), [iss.slug]: next };
                          update(index, { issuePricing: nextMap });
                        };
                        const toggleExcluded = (hide: boolean) => {
                          const current = new Set(d.excludedIssues ?? []);
                          if (hide) current.add(iss.slug);
                          else current.delete(iss.slug);
                          update(index, { excludedIssues: Array.from(current) });
                        };
                        const parseNum = (val: string): number | null => {
                          if (!val.trim()) return null;
                          const n = Number(val);
                          return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
                        };
                        return (
                          <tr key={iss.slug} className={isExcluded ? "opacity-50" : undefined}>
                            <td className="py-1.5 pr-2 font-medium text-gray-800 whitespace-nowrap">
                              {iss.name}
                            </td>
                            <td className="py-1.5 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isExcluded || Boolean(ov.callForQuote)}
                                value={ov.regular ?? ""}
                                placeholder="—"
                                onChange={(e) => setOv({ regular: parseNum(e.target.value) })}
                                className="w-20 px-2 py-1 text-[12px] bg-white border border-gray-300 rounded disabled:bg-gray-100"
                              />
                            </td>
                            <td className="py-1.5 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isExcluded || Boolean(ov.callForQuote)}
                                value={ov.middle ?? ""}
                                placeholder="—"
                                onChange={(e) => setOv({ middle: parseNum(e.target.value) })}
                                className="w-20 px-2 py-1 text-[12px] bg-white border border-gray-300 rounded disabled:bg-gray-100"
                              />
                            </td>
                            <td className="py-1.5 px-1.5">
                              <input
                                type="number"
                                min={0}
                                disabled={isExcluded || Boolean(ov.callForQuote)}
                                value={ov.premium ?? ""}
                                placeholder="—"
                                onChange={(e) => setOv({ premium: parseNum(e.target.value) })}
                                className="w-20 px-2 py-1 text-[12px] bg-white border border-gray-300 rounded disabled:bg-gray-100"
                              />
                            </td>
                            <td className="py-1.5 px-1.5">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700">
                                <input
                                  type="checkbox"
                                  disabled={isExcluded}
                                  checked={Boolean(ov.callForQuote)}
                                  onChange={(e) => setOv({ callForQuote: e.target.checked })}
                                  className="rounded border-gray-300"
                                />
                                <span>Quote</span>
                              </label>
                            </td>
                            <td className="py-1.5 pl-2">
                              <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700">
                                <input
                                  type="checkbox"
                                  checked={isExcluded}
                                  onChange={(e) => toggleExcluded(e.target.checked)}
                                  className="rounded border-gray-300"
                                />
                                <span>404</span>
                              </label>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
              {showCsvModal && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                  <div className="bg-white rounded-[10px] shadow-xl max-w-lg w-full p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[15px] font-semibold text-gray-900">
                        Import Price Sheet (CSV)
                      </h3>
                      <button
                        type="button"
                        onClick={() => setShowCsvModal(false)}
                        className="text-gray-400 hover:text-gray-700"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-[12px] text-gray-600">
                      Paste CSV rows in format: <code>Model, Regular, Middle, Premium, Back Glass, Battery</code>. Use <code>n/a</code>, <code>x</code>, or <code>Parts + ...</code> for Call for Quote.
                    </p>
                    <textarea
                      rows={8}
                      value={csvText}
                      onChange={(e) => setCsvText(e.target.value)}
                      placeholder={"iPhone 16 Pro,125,175,400,200,110\nGalaxy S24,,,280,80,\nGalaxy Z Fold 6,n/a,n/a,n/a,n/a,n/a"}
                      className="w-full p-2.5 text-[12px] font-mono border border-gray-300 rounded-[6px]"
                    />
                    {csvStatus && (
                      <p className="text-[12px] text-red-600">{csvStatus}</p>
                    )}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCsvModal(false)}
                        className="px-3 py-1.5 text-[12px] border border-gray-300 rounded-[6px] text-gray-700 hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={parseAndApplyCsv}
                        className="px-3 py-1.5 text-[12px] font-medium bg-gray-900 text-white rounded-[6px] hover:bg-gray-800"
                      >
                        Apply CSV Prices
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <CatalogSeoEditor
              key={isNew ? `new-device-${index}` : `device-${d.category}-${d.slug}`}
              value={d.seo ?? {}}
              defaults={{
                ...buildDeviceDefaultSeo(d),
                schemaType: "LocalBusiness",
              }}
              contentHtml={buildDeviceModelContentHtml(
                d,
                issues.filter((iss) => iss.category === d.category)
              )}
              livePath={!isNew && d.slug ? `/repairs/${d.category}/${d.slug}` : null}
              urlSlug={`repairs/${d.category}/${d.slug || "device"}`}
              featuredImage={d.image}
              onFeaturedImageChange={(url) => update(index, { image: url })}
              onChange={(nextSeo) => update(index, { seo: nextSeo })}
              allowResetToAuto={true}
            />
            <RepairTabsEditor
              value={d}
              onChange={(patch) => update(index, patch)}
              defaults={{
                specifications: getDefaultServiceSpecs(
                  `${d.name || "Device"} Repair`,
                  d.categoryName || "Smartphone Repair",
                  d.name ? [d.name] : []
                ),
                keyFeatures: getDefaultServiceFeatures(`${d.name || "Device"} Repair`),
                whyChooseHeadline: DEFAULT_WHY_CHOOSE_HEADLINE,
                whyChooseText: DEFAULT_WHY_CHOOSE_TEXT,
                whyChooseStats: DEFAULT_WHY_CHOOSE_STATS,
                faqs: getDefaultServiceFaqs(`${d.name || "Device"} Repair`),
              }}
            />
            <p className="sm:col-span-2 text-[12px] text-gray-500 bg-gray-50 rounded-[6px] px-3 py-2">
              Pages: <code>/repairs/{d.category}/{d.slug || "…"}</code> and {repairCounts[d.category] ?? 0} repair page(s) under it.
            </p>
          </div>
        )}
      />
      <MediaModal
        isOpen={mediaFor !== null}
        onClose={() => setMediaFor(null)}
        initialSelectedUrl={mediaFor !== null ? devices[mediaFor]?.image : undefined}
        onSelect={(payload) => {
          if (mediaFor !== null) update(mediaFor, { image: payload.url });
          setMediaFor(null);
        }}
      />
    </>
  );
}
