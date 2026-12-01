"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Columns3,
  ExternalLink,
  Eye,
  FileText,
  LayoutTemplate,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  DEFAULT_FOOTER_CONFIG,
  newFooterId,
  type FooterColumn,
  type FooterConfig,
  type FooterLinkItem,
} from "@/lib/footerMenuData";
import { getFooterMenuAction, saveFooterMenuAction } from "@/actions/navMenu";
import { getCmsPagesAction } from "@/actions/cmsPages";

const inputCls =
  "h-[34px] w-full rounded-[6px] border border-[#d1d5db] bg-white px-2.5 text-[13px] focus:outline-none focus:border-[#009691]";
const labelCls = "flex flex-col gap-1 text-[12px] font-semibold text-gray-700";

function LinkInput({
  value,
  onChange,
  pages,
  listId,
}: {
  value: string;
  onChange: (v: string) => void;
  pages: { name: string; path: string }[];
  listId: string;
}) {
  return (
    <>
      <input
        className={`${inputCls} font-mono`}
        value={value}
        list={listId}
        placeholder="/page or https://..."
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id={listId}>
        {pages.map((p) => (
          <option key={p.path} value={p.path}>
            {p.name}
          </option>
        ))}
      </datalist>
    </>
  );
}

export default function FooterManagerPage() {
  const [config, setConfig] = useState<FooterConfig>(DEFAULT_FOOTER_CONFIG);
  const [selectedColId, setSelectedColId] = useState<string>(
    DEFAULT_FOOTER_CONFIG.columns[0].id
  );
  const [activeTab, setActiveTab] = useState<"columns" | "legal" | "brand">(
    "columns"
  );
  const [pages, setPages] = useState<{ name: string; path: string }[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const [newBadge, setNewBadge] = useState("");

  useEffect(() => {
    getFooterMenuAction()
      .then((res) => {
        if (res.success && res.footer) {
          setConfig(res.footer);
          if (res.footer.columns[0]) setSelectedColId(res.footer.columns[0].id);
        } else {
          flash(false, `Could not load footer: ${res.error ?? "unknown error"}`);
        }
      })
      .catch(console.error);

    getCmsPagesAction()
      .then((res) => {
        if (res.success && res.pages) {
          setPages(res.pages.map((p) => ({ name: p.name, path: p.path })));
        }
      })
      .catch(console.error);
  }, []);

  const flash = (ok: boolean, text: string) => {
    setToast({ ok, text });
    setTimeout(() => setToast(null), 3200);
  };

  const update = (next: FooterConfig) => {
    setConfig(next);
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const res = await saveFooterMenuAction(config);
    setSaving(false);
    if (res.success) {
      setDirty(false);
      flash(true, "Footer saved & published to all live pages.");
    } else {
      flash(false, `Not saved: ${res.error ?? "unknown error"}`);
    }
  };

  const handleReset = async () => {
    if (!confirm("Reset footer menu & links back to the default layout?")) return;
    const res = await saveFooterMenuAction(DEFAULT_FOOTER_CONFIG);
    if (res.success) {
      setConfig(DEFAULT_FOOTER_CONFIG);
      setSelectedColId(DEFAULT_FOOTER_CONFIG.columns[0].id);
      setDirty(false);
      flash(true, "Footer reset to default and saved.");
    } else {
      flash(false, `Could not reset: ${res.error ?? "unknown error"}`);
    }
  };

  const columns = config.columns || [];
  const selectedCol =
    columns.find((c) => c.id === selectedColId) ?? columns[0] ?? null;

  const patchColumn = (colId: string, patch: Partial<FooterColumn>) =>
    update({
      ...config,
      columns: columns.map((c) => (c.id === colId ? { ...c, ...patch } : c)),
    });

  const addColumn = () => {
    const newCol: FooterColumn = {
      id: newFooterId("col"),
      title: "New Column",
      links: [{ id: newFooterId("link"), label: "New Link", href: "/" }],
    };
    update({ ...config, columns: [...columns, newCol] });
    setSelectedColId(newCol.id);
    setActiveTab("columns");
  };

  const deleteColumn = (colId: string) => {
    if (columns.length <= 1) {
      flash(false, "Keep at least 1 footer link column.");
      return;
    }
    const next = columns.filter((c) => c.id !== colId);
    update({ ...config, columns: next });
    if (selectedColId === colId && next[0]) setSelectedColId(next[0].id);
  };

  const moveColumn = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= columns.length) return;
    const next = [...columns];
    [next[index], next[to]] = [next[to], next[index]];
    update({ ...config, columns: next });
  };

  const patchPolicyLinks = (nextLinks: FooterLinkItem[]) =>
    update({ ...config, policyLinks: nextLinks });

  return (
    <div className="p-4 sm:p-6 max-w-[1400px] mx-auto flex flex-col gap-5">
      {/* 1. HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-semibold tracking-wider text-[#009691] uppercase">
            Website Navigation
          </span>
          <h1 className="text-[22px] font-bold text-[#111111] tracking-tight">
            Footer &amp; Menu Link Management
          </h1>
          <p className="text-[13px] text-gray-500 mt-0.5">
            Manage footer columns, service links, policy links, CTA button, and legal disclaimers across the entire website.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/admin/navigation"
            className="h-[34px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-gray-50 text-[13px] font-medium text-gray-700 inline-flex items-center gap-1.5"
          >
            <span>Header Menus</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleReset}
            className="h-[34px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-gray-50 text-[13px] font-medium text-gray-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="h-[34px] px-4 rounded-[6px] bg-[#009691] hover:bg-[#007f7b] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? "Saving…" : dirty ? "Save & Publish*" : "Save Footer"}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`rounded-[6px] border px-3 py-2 text-[13px] font-medium inline-flex items-center gap-2 ${
            toast.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {toast.ok && <Check className="w-4 h-4" />}
          {toast.text}
        </div>
      )}

      {/* 2. LIVE FOOTER PREVIEW */}
      <div className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden shadow-2xs">
        <div className="flex items-center justify-between bg-[#fafafa] border-b border-[#e8e8e8] px-4 py-2">
          <div className="flex items-center gap-2 text-[12px] font-bold text-gray-600 uppercase tracking-wider">
            <Eye className="w-3.5 h-3.5" />
            Live Footer Preview
          </div>
          <span className="text-[11px] text-gray-500">
            Click a column below to edit its menu links
          </span>
        </div>

        <div className="p-4 sm:p-6 bg-[#fcfcfc] space-y-3">
          {/* Dark Footer Card Preview */}
          <div className="bg-[#111315] text-white rounded-2xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4 space-y-2">
              <div className="text-[14px] font-bold">SMARTFONE DOCTOR</div>
              <div className="text-[11px] text-neutral-400 uppercase tracking-wider">
                {config.brandSubtitle}
              </div>
              <p className="text-[12px] text-neutral-400 leading-relaxed pt-1">
                {config.brandTagline}
              </p>
            </div>

            <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {columns.map((col, idx) => {
                const isSelected = activeTab === "columns" && col.id === selectedCol?.id;
                const isLast = idx === columns.length - 1;
                return (
                  <div
                    key={col.id}
                    onClick={() => {
                      setSelectedColId(col.id);
                      setActiveTab("columns");
                    }}
                    className={`rounded-xl p-3 cursor-pointer transition-all border ${
                      isSelected
                        ? "border-[#009691] bg-white/[0.06]"
                        : "border-transparent hover:border-white/15"
                    }`}
                  >
                    <div className="text-[13px] font-bold text-white mb-2">
                      {col.title}
                    </div>
                    <ul className="space-y-1 text-[12px] text-neutral-300">
                      {col.links.map((lk) => (
                        <li key={lk.id} className="truncate">
                          {lk.label}
                        </li>
                      ))}
                    </ul>
                    {isLast && config.cta.enabled && (
                      <div className="mt-3 py-1.5 px-3 rounded-lg bg-[#00807A] text-white text-[11px] font-bold text-center uppercase tracking-wider">
                        {config.cta.label}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Light Legal Strip Preview */}
          <div className="bg-[#f4f4f6] border border-neutral-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-neutral-700">
            <div className="flex flex-wrap items-center gap-2">
              {config.badges.map((b, i) => (
                <span
                  key={`${b}-${i}`}
                  className="px-2 py-0.5 rounded bg-white border border-neutral-300 font-semibold"
                >
                  {b}
                </span>
              ))}
              <span className="text-neutral-500 ml-2">{config.copyrightText}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-medium">
              {config.policyLinks.map((p) => (
                <span key={p.id}>{p.label}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. EDITOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT SIDEBAR: Sections / Columns */}
        <div className="lg:col-span-4 bg-white border border-[#e8e8e8] rounded-[8px] shadow-2xs overflow-hidden self-start">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#e8e8e8]">
            <div className="flex items-center gap-2 text-[13px] font-bold text-[#111111]">
              <Columns3 className="w-4 h-4 text-[#009691]" />
              Footer Columns ({columns.length})
            </div>
            <button
              type="button"
              onClick={addColumn}
              className="h-[28px] px-2.5 rounded-[5px] bg-[#009691] hover:bg-[#007f7b] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Column
            </button>
          </div>

          <div className="divide-y divide-[#f2f2f2]">
            {columns.map((col, idx) => {
              const isSelected = activeTab === "columns" && col.id === selectedCol?.id;
              return (
                <div
                  key={col.id}
                  onClick={() => {
                    setSelectedColId(col.id);
                    setActiveTab("columns");
                  }}
                  className={`px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    isSelected ? "bg-[#009691]/8 border-l-3 border-l-[#009691]" : "hover:bg-[#fafafa]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#111111] truncate">
                      {col.title}
                    </div>
                    <div className="text-[11px] text-gray-500">
                      {col.links.length} link{col.links.length === 1 ? "" : "s"}
                    </div>
                  </div>
                  <div
                    className="flex items-center gap-1 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      title="Move up"
                      disabled={idx === 0}
                      onClick={() => moveColumn(idx, -1)}
                      className="p-1 rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Move down"
                      disabled={idx === columns.length - 1}
                      onClick={() => moveColumn(idx, 1)}
                      className="p-1 rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete column"
                      onClick={() => deleteColumn(col.id)}
                      className="p-1 rounded hover:bg-red-50 text-gray-500 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT PANEL: Active Tab Editor */}
        <div className="lg:col-span-8 bg-white border border-[#e8e8e8] rounded-[8px] shadow-2xs overflow-hidden">
          <div className="flex flex-wrap border-b border-[#e8e8e8] bg-[#fafafa]">
            <button
              type="button"
              onClick={() => setActiveTab("columns")}
              className={`px-4 py-2.5 text-[13px] font-semibold flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === "columns"
                  ? "border-[#009691] text-[#009691] bg-white"
                  : "border-transparent text-gray-600 hover:text-[#111111]"
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              Column Menu Links
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("legal")}
              className={`px-4 py-2.5 text-[13px] font-semibold flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === "legal"
                  ? "border-[#009691] text-[#009691] bg-white"
                  : "border-transparent text-gray-600 hover:text-[#111111]"
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              Policy Links &amp; Legal
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("brand")}
              className={`px-4 py-2.5 text-[13px] font-semibold flex items-center gap-1.5 border-b-2 cursor-pointer ${
                activeTab === "brand"
                  ? "border-[#009691] text-[#009691] bg-white"
                  : "border-transparent text-gray-600 hover:text-[#111111]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Brand Blurb &amp; CTA
            </button>
          </div>

          {/* TAB 1: COLUMN LINKS */}
          {activeTab === "columns" && selectedCol && (
            <div className="p-4 sm:p-5 flex flex-col gap-4">
              <label className={labelCls}>
                Column Heading
                <input
                  className={inputCls}
                  value={selectedCol.title}
                  onChange={(e) =>
                    patchColumn(selectedCol.id, { title: e.target.value })
                  }
                />
              </label>

              <div className="flex flex-col gap-2.5 pt-2 border-t border-[#f0f0f0]">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-gray-700">
                    Links in &ldquo;{selectedCol.title}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchColumn(selectedCol.id, {
                        links: [
                          ...selectedCol.links,
                          {
                            id: newFooterId("lk"),
                            label: "New Link",
                            href: "/",
                          },
                        ],
                      })
                    }
                    className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[12px] font-semibold inline-flex items-center gap-1 hover:border-[#111111] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Link
                  </button>
                </div>

                {selectedCol.links.map((lk, i, list) => {
                  const setLinks = (next: FooterLinkItem[]) =>
                    patchColumn(selectedCol.id, { links: next });
                  const swap = (to: number) => {
                    const next = [...list];
                    [next[i], next[to]] = [next[to], next[i]];
                    setLinks(next);
                  };
                  return (
                    <div
                      key={lk.id}
                      className="p-2.5 rounded-[6px] border border-[#e5e7eb] bg-[#fafafa] flex flex-col sm:flex-row sm:items-center gap-2"
                    >
                      <input
                        className={inputCls}
                        value={lk.label}
                        placeholder="Link Label"
                        onChange={(e) =>
                          setLinks(
                            list.map((item) =>
                              item.id === lk.id
                                ? { ...item, label: e.target.value }
                                : item
                            )
                          )
                        }
                      />
                      <LinkInput
                        value={lk.href}
                        onChange={(href) =>
                          setLinks(
                            list.map((item) =>
                              item.id === lk.id ? { ...item, href } : item
                            )
                          )
                        }
                        pages={pages}
                        listId="footer-pages"
                      />
                      <div className="flex items-center gap-1.5 shrink-0">
                        <label
                          title="Open in new tab"
                          className="inline-flex items-center gap-1 text-[11px] text-gray-600 px-1.5 cursor-pointer select-none whitespace-nowrap"
                        >
                          <input
                            type="checkbox"
                            className="accent-[#009691]"
                            checked={Boolean(lk.openInNewTab)}
                            onChange={(e) =>
                              setLinks(
                                list.map((item) =>
                                  item.id === lk.id
                                    ? { ...item, openInNewTab: e.target.checked }
                                    : item
                                )
                              )
                            }
                          />
                          New tab
                        </label>
                        <button
                          type="button"
                          title="Move up"
                          disabled={i === 0}
                          onClick={() => swap(i - 1)}
                          className="p-1.5 rounded hover:bg-gray-200 text-gray-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          disabled={i === list.length - 1}
                          onClick={() => swap(i + 1)}
                          className="p-1.5 rounded hover:bg-gray-200 text-gray-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete link"
                          onClick={() =>
                            setLinks(list.filter((item) => item.id !== lk.id))
                          }
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {selectedCol.links.length === 0 && (
                  <p className="text-[12px] text-gray-500">
                    No links in this column yet. Click &ldquo;Add Link&rdquo; above.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: POLICY LINKS & LEGAL */}
          {activeTab === "legal" && (
            <div className="p-4 sm:p-5 flex flex-col gap-5">
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-bold text-[#111111]">
                    Bottom Policy Links
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchPolicyLinks([
                        ...config.policyLinks,
                        { id: newFooterId("pol"), label: "New Policy", href: "/" },
                      ])
                    }
                    className="h-[28px] px-2.5 rounded-[5px] border border-[#d1d5db] bg-white text-[12px] font-semibold inline-flex items-center gap-1 hover:border-[#111111] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Policy Link
                  </button>
                </div>

                {config.policyLinks.map((pol, i, list) => {
                  const swap = (to: number) => {
                    const next = [...list];
                    [next[i], next[to]] = [next[to], next[i]];
                    patchPolicyLinks(next);
                  };
                  return (
                    <div
                      key={pol.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-2"
                    >
                      <input
                        className={inputCls}
                        value={pol.label}
                        placeholder="Policy Label"
                        onChange={(e) =>
                          patchPolicyLinks(
                            list.map((item) =>
                              item.id === pol.id
                                ? { ...item, label: e.target.value }
                                : item
                            )
                          )
                        }
                      />
                      <LinkInput
                        value={pol.href}
                        onChange={(href) =>
                          patchPolicyLinks(
                            list.map((item) =>
                              item.id === pol.id ? { ...item, href } : item
                            )
                          )
                        }
                        pages={pages}
                        listId="footer-pages"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          title="Move up"
                          disabled={i === 0}
                          onClick={() => swap(i - 1)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Move down"
                          disabled={i === list.length - 1}
                          onClick={() => swap(i + 1)}
                          className="p-1.5 rounded hover:bg-gray-100 text-gray-500 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Delete policy link"
                          onClick={() =>
                            patchPolicyLinks(list.filter((item) => item.id !== pol.id))
                          }
                          className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Trust Badges */}
              <div className="pt-4 border-t border-[#f0f0f0] flex flex-col gap-2">
                <span className="text-[12px] font-semibold text-gray-700">
                  Trust Badges
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {config.badges.map((b, idx) => (
                    <span
                      key={`${b}-${idx}`}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-[#f4f4f6] border border-[#d1d5db] text-[12px] font-semibold text-[#111111]"
                    >
                      {b}
                      <button
                        type="button"
                        onClick={() =>
                          update({
                            ...config,
                            badges: config.badges.filter((_, j) => j !== idx),
                          })
                        }
                        className="text-gray-500 hover:text-red-600 cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 max-w-sm">
                  <input
                    className={inputCls}
                    value={newBadge}
                    placeholder="Add badge (e.g. 90-Day Warranty)"
                    onChange={(e) => setNewBadge(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = newBadge.trim();
                      if (!clean) return;
                      update({ ...config, badges: [...config.badges, clean] });
                      setNewBadge("");
                    }}
                    className="h-[34px] px-3 rounded-[6px] border border-[#d1d5db] bg-white text-[12px] font-semibold hover:border-[#111111] shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              <label className={labelCls}>
                Copyright Line
                <input
                  className={inputCls}
                  value={config.copyrightText}
                  onChange={(e) =>
                    update({ ...config, copyrightText: e.target.value })
                  }
                />
              </label>

              <label className={labelCls}>
                Legal Disclaimer
                <textarea
                  rows={4}
                  className="w-full rounded-[6px] border border-[#d1d5db] bg-white p-2.5 text-[12.5px] leading-relaxed focus:outline-none focus:border-[#009691]"
                  value={config.disclaimerText}
                  onChange={(e) =>
                    update({ ...config, disclaimerText: e.target.value })
                  }
                />
              </label>
            </div>
          )}

          {/* TAB 3: BRAND BLURB & CTA */}
          {activeTab === "brand" && (
            <div className="p-4 sm:p-5 flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className={labelCls}>
                  Brand Subtitle (under logo)
                  <input
                    className={inputCls}
                    value={config.brandSubtitle}
                    onChange={(e) =>
                      update({ ...config, brandSubtitle: e.target.value })
                    }
                  />
                </label>
                <label className={labelCls}>
                  Brand Tagline
                  <input
                    className={inputCls}
                    value={config.brandTagline}
                    onChange={(e) =>
                      update({ ...config, brandTagline: e.target.value })
                    }
                  />
                </label>
              </div>

              <div className="pt-4 border-t border-[#f0f0f0] flex flex-col gap-3">
                <label className="flex items-center gap-2 text-[13px] font-bold text-[#111111] cursor-pointer">
                  <input
                    type="checkbox"
                    className="accent-[#009691]"
                    checked={config.cta.enabled}
                    onChange={(e) =>
                      update({
                        ...config,
                        cta: { ...config.cta, enabled: e.target.checked },
                      })
                    }
                  />
                  Show Footer CTA Button
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={labelCls}>
                    CTA Button Text
                    <input
                      className={inputCls}
                      value={config.cta.label}
                      onChange={(e) =>
                        update({
                          ...config,
                          cta: { ...config.cta, label: e.target.value },
                        })
                      }
                    />
                  </label>
                  <label className={labelCls}>
                    CTA Button Link
                    <LinkInput
                      value={config.cta.href}
                      onChange={(href) =>
                        update({
                          ...config,
                          cta: { ...config.cta, href },
                        })
                      }
                      pages={pages}
                      listId="footer-pages"
                    />
                  </label>
                </div>

                <p className="text-[11.5px] text-gray-500">
                  Contact phone, address, business hours, and social icons are automatically synced from{" "}
                  <Link href="/admin/seo" className="text-[#009691] underline">
                    Google Schema &amp; SEO → General
                  </Link>
                  .
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
