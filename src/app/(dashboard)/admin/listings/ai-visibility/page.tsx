"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useStoreContext } from "@/lib/storeContext";
import { useListings, CATALOG_DIRECTORIES } from "@/lib/listingsContext";
import {
  getGeoNeighborhoodsAction,
  upsertGeoNeighborhoodAction,
  deleteGeoNeighborhoodAction,
  getAeoBrandGuardrailsAction,
  upsertAeoBrandGuardrailAction,
  deleteAeoBrandGuardrailAction,
  getAeoSimulatedPromptsAction,
  upsertAeoSimulatedPromptAction,
  deleteAeoSimulatedPromptAction,
  getKnowledgeGraphEntityAction,
  updateKnowledgeGraphEntityAction,
  probeLiveAiVisibilityAction,
  runLiveVisibilityAuditAction,
  type LiveAiProbeResult,
  type LiveVisibilityAuditResult,
} from "@/actions/geoAeo";
import {
  RefreshCw,
  ChevronRight,
  Check,
  Copy,
  X,
  Plus,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";

type AiTab = "overview" | "neighborhoods" | "schema-crawlers" | "guardrails";
type StudioArtifact = "jsonld" | "llms" | "robots";

interface GeoNeighborhood {
  id: string;
  storeId: number;
  name: string;
  type: "Campus" | "Commercial Corridor" | "Transit Hub" | "Neighborhood";
  radius: string;
  zipCodes: string[];
  keyLandmarks: string[];
  status: string;
}

interface BrandTruthGuardrail {
  id: string;
  topic: string;
  claim: string;
  canonicalAnswer: string;
  sourcesVerified: string[];
  status: string;
}

interface TrackedPrompt {
  id: string;
  queryTemplate: string;
  intent: string;
  category: string;
  expectedCitation: string;
  verifiedStatus: string;
  storeId?: number | null;
}

const STORE_GEO_CONTEXT: Record<
  number,
  { landmark: string; neighborhood: string; street: string; zip: string }
> = {
  1: {
    landmark: "52nd St Station",
    neighborhood: "West Philadelphia",
    street: "33 S 52nd St",
    zip: "19139",
  },
  2: {
    landmark: "Drexel & UPenn",
    neighborhood: "University City Philly",
    street: "4016 Lancaster Ave",
    zip: "19104",
  },
  3: {
    landmark: "Lancaster Ave Trolley",
    neighborhood: "West Powelton / University City",
    street: "4060 Lancaster Ave",
    zip: "19104",
  },
};

const CORE_AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "PerplexityBot",
  "ClaudeBot",
  "Google-Extended",
  "Applebot-Extended",
];

export default function AiVisibilityPage() {
  const { stores, selectedStoreId, selectedStore, isAllStores } = useStoreContext();
  const { directories, connectors, isLoading: listingsLoading } = useListings();
  const storeShortName = selectedStore.name.replace("SmartFoneDoctor - ", "");

  const [activeTab, setActiveTab] = useState<AiTab>("overview");
  const [activeArtifact, setActiveArtifact] = useState<StudioArtifact>("jsonld");
  const [promptCategory, setPromptCategory] = useState<string>("All");
  const [isScanning, setIsScanning] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<{
    tone: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Live audited site & DB telemetry
  const [audit, setAudit] = useState<LiveVisibilityAuditResult | null>(null);
  const [isLoadingDb, setIsLoadingDb] = useState(true);

  // Real PostgreSQL GEO & AEO state
  const [neighborhoods, setNeighborhoods] = useState<GeoNeighborhood[]>([]);
  const [guardrails, setGuardrails] = useState<BrandTruthGuardrail[]>([]);
  const [prompts, setPrompts] = useState<TrackedPrompt[]>([]);
  const [newPromptText, setNewPromptText] = useState("");
  const [isAddingPrompt, setIsAddingPrompt] = useState(false);

  // Live AI Probe state
  const [probeQuery, setProbeQuery] = useState(
    "Best same-day iPhone 15 Pro screen repair near 52nd St Philadelphia"
  );
  const [probeResult, setProbeResult] = useState<LiveAiProbeResult | null>(null);
  const [isProbing, setIsProbing] = useState(false);

  // Knowledge Graph Editor state
  const [kgWikidata, setKgWikidata] = useState("");
  const [kgGoogleId, setKgGoogleId] = useState("");
  const [kgSameAsText, setKgSameAsText] = useState("");
  const [isSavingKg, setIsSavingKg] = useState(false);

  // Neighborhood Add Form
  const [showNeighborForm, setShowNeighborForm] = useState(false);
  const [newNeighborName, setNewNeighborName] = useState("");
  const [newNeighborType, setNewNeighborType] =
    useState<GeoNeighborhood["type"]>("Neighborhood");
  const [newNeighborRadius, setNewNeighborRadius] = useState("2.0 mi");
  const [newNeighborZips, setNewNeighborZips] = useState("");
  const [newNeighborLandmarks, setNewNeighborLandmarks] = useState("");

  // Guardrail Add Form
  const [showGuardForm, setShowGuardForm] = useState(false);
  const [newGuardTopic, setNewGuardTopic] = useState("");
  const [newGuardClaim, setNewGuardClaim] = useState("");
  const [newGuardAnswer, setNewGuardAnswer] = useState("");
  const [newGuardSources, setNewGuardSources] = useState("Website, llms.txt");

  const runLiveAudit = useCallback(async (showBanner: boolean) => {
    setIsScanning(true);
    const res = await runLiveVisibilityAuditAction();
    setAudit(res);
    setIsScanning(false);

    if (showBanner) {
      if (!res.success) {
        setNoticeBanner({
          tone: "error",
          text: res.error || "Live site audit failed.",
        });
      } else {
        const techPassed = [
          res.robots.ok && res.robots.allowedBots.length >= 4,
          res.sitemap.ok && res.sitemap.urlCount > 0,
          res.llmsTxt.ok,
          res.llmsFullTxt.ok,
          res.schema.ok,
        ].filter(Boolean).length;
        setNoticeBanner({
          tone: techPassed >= 4 ? "success" : "warning",
          text: `Live audit complete (${new Date(res.checkedAt).toLocaleTimeString()}): ${techPassed}/5 site crawler & schema checks passed · ${res.sitemap.urlCount} sitemap URLs detected.`,
        });
      }
    }
  }, []);

  useEffect(() => {
    async function loadAllData() {
      const [neighRes, guardRes, promptRes, kgRes] = await Promise.all([
        getGeoNeighborhoodsAction(),
        getAeoBrandGuardrailsAction(),
        getAeoSimulatedPromptsAction(),
        getKnowledgeGraphEntityAction(),
      ]);

      if (neighRes.success && neighRes.neighborhoods) {
        setNeighborhoods(neighRes.neighborhoods as GeoNeighborhood[]);
      }
      if (guardRes.success && guardRes.guardrails) {
        setGuardrails(guardRes.guardrails as BrandTruthGuardrail[]);
      }
      if (promptRes.success && promptRes.prompts) {
        setPrompts(promptRes.prompts as TrackedPrompt[]);
      }
      if (kgRes.success && kgRes.entity) {
        setKgWikidata(kgRes.entity.wikidataId || "");
        setKgGoogleId(kgRes.entity.googleKnowledgeGraphId || "");
        setKgSameAsText((kgRes.entity.sameAsUrls || []).join("\n"));
      }
      setIsLoadingDb(false);
    }

    void loadAllData();
    void runLiveAudit(false);
  }, [runLiveAudit]);

  const connectedApiCount = useMemo(
    () => connectors.filter((c) => c.connected).length,
    [connectors]
  );

  const gbpConnected = useMemo(
    () => Boolean(connectors.find((c) => c.id === "google-gbp")?.connected),
    [connectors]
  );

  const listingMetrics = useMemo(() => {
    const entries = isAllStores
      ? directories.flatMap((d) => stores.map((st) => d.stores[st.id]))
      : directories.map((d) => d.stores[selectedStoreId]);

    const total = entries.length;
    const synced = entries.filter((e) => e?.status === "Synced").length;
    const mismatch = entries.filter((e) => e?.status === "Mismatch").length;
    const missing = entries.filter((e) => !e || e.status === "Missing").length;
    return { total, synced, mismatch, missing };
  }, [directories, stores, isAllStores, selectedStoreId]);

  const getDirScore = useCallback(
    (dirId: string, storeId?: number) => {
      const dir = directories.find((d) => d.id === dirId);
      if (!dir) return { score: 0, status: "Missing" as const };
      if (storeId) {
        const entry = dir.stores[storeId];
        return { score: entry?.napMatch ?? 0, status: entry?.status ?? ("Missing" as const) };
      }
      const vals = stores.map((st) => dir.stores[st.id]?.napMatch ?? 0);
      const avg = vals.length
        ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
        : 0;
      const anySynced = stores.some((st) => dir.stores[st.id]?.status === "Synced");
      return {
        score: avg,
        status: anySynced ? ("Synced" as const) : ("Missing" as const),
      };
    },
    [directories, stores]
  );

  const techChecks = useMemo(() => {
    const robotsOk = Boolean(audit?.robots.ok && audit.robots.allowedBots.length >= 4);
    const sitemapOk = Boolean(audit?.sitemap.ok && audit.sitemap.urlCount > 10);
    const llmsOk = Boolean(audit?.llmsTxt.ok && audit?.llmsFullTxt.ok);
    const schemaOk = Boolean(
      audit?.schema.ok &&
        (audit.schema.types.includes("LocalBusiness") ||
          audit.schema.types.includes("ElectronicsStore"))
    );
    const hasAiKey = Boolean(
      audit?.aiProviders.geminiConfigured || audit?.aiProviders.openaiConfigured
    );

    const passedTechCount = [robotsOk, sitemapOk, llmsOk, audit?.llmsFullTxt.ok ?? false, schemaOk].filter(
      Boolean
    ).length;

    return {
      robotsOk,
      sitemapOk,
      llmsOk,
      schemaOk,
      hasAiKey,
      passedTechCount,
      totalTechCount: 5,
    };
  }, [audit]);

  const checklistItems = useMemo(() => {
    return [
      {
        id: "robots",
        title: "AI crawler permissions in /robots.txt",
        detail: audit
          ? audit.robots.ok
            ? `HTTP ${audit.robots.status} · ${audit.robots.allowedBots.length}/${CORE_AI_BOTS.length} bots allowed`
            : `HTTP ${audit.robots.status || "Failed"} fetching /robots.txt`
          : "Checking live /robots.txt…",
        engine: "All AI Crawlers",
        badge: audit?.robots.ok ? `HTTP ${audit.robots.status}` : "Unverified",
        passed: techChecks.robotsOk,
        actionLabel: "View robots.txt",
        onClick: () => {
          setActiveArtifact("robots");
          setActiveTab("schema-crawlers");
        },
      },
      {
        id: "llms",
        title: "Markdown AI manifests (/llms.txt & /llms-full.txt)",
        detail: audit
          ? audit.llmsTxt.ok
            ? `/llms.txt ${audit.llmsTxt.bytes.toLocaleString()} B · /llms-full.txt ${audit.llmsFullTxt.bytes.toLocaleString()} B`
            : "Failed to fetch live /llms.txt"
          : "Checking live /llms.txt…",
        engine: "LLMs & Agents",
        badge: audit?.llmsTxt.ok ? `HTTP ${audit.llmsTxt.status}` : "Unverified",
        passed: techChecks.llmsOk,
        actionLabel: "View /llms.txt",
        onClick: () => {
          setActiveArtifact("llms");
          setActiveTab("schema-crawlers");
        },
      },
      {
        id: "sitemap",
        title: "Dynamic XML sitemap coverage (/sitemap.xml)",
        detail: audit
          ? audit.sitemap.ok
            ? `${audit.sitemap.urlCount} pages listed`
            : `HTTP ${audit.sitemap.status || "Error"} fetching sitemap`
          : "Checking live /sitemap.xml…",
        engine: "Search & RAG",
        badge: audit ? `${audit.sitemap.urlCount} URLs` : "Checking…",
        passed: techChecks.sitemapOk,
        href: "/sitemap.xml",
        actionLabel: "Open sitemap",
      },
      {
        id: "schema",
        title: "Structured JSON-LD LocalBusiness / ElectronicsStore",
        detail: audit
          ? audit.schema.ok
            ? `Detected ${audit.schema.types.join(", ")}`
            : "No structured JSON-LD detected on live pages"
          : "Inspecting live JSON-LD…",
        engine: "Google & Rich Results",
        badge: `${audit?.schema.types.length ?? 0} types`,
        passed: techChecks.schemaOk,
        actionLabel: "Inspect JSON-LD",
        onClick: () => {
          setActiveArtifact("jsonld");
          setActiveTab("schema-crawlers");
        },
      },
      {
        id: "apis",
        title: "External directory API credentials & citation sync",
        detail: `${connectedApiCount}/${connectors.length} providers configured · ${listingMetrics.synced}/${listingMetrics.total} store citations synced`,
        engine: "Directories",
        badge:
          connectedApiCount > 0
            ? `${connectedApiCount} connected`
            : "0 configured",
        passed: connectedApiCount > 0 && listingMetrics.synced > 0,
        href: "/admin/listings/api-sync",
        actionLabel: connectedApiCount > 0 ? "Manage APIs" : "Connect APIs",
      },
      {
        id: "ai-key",
        title: "Live AI citation probe API key (Gemini or OpenAI)",
        detail: techChecks.hasAiKey
          ? `Configured (${
              audit?.aiProviders.geminiConfigured ? "Gemini " : ""
            }${audit?.aiProviders.openaiConfigured ? "OpenAI" : ""})`
          : "Add GEMINI_API_KEY or OPENAI_API_KEY in Settings for live prompt testing",
        engine: "Gemini / ChatGPT",
        badge: techChecks.hasAiKey ? "API Ready" : "Key Needed",
        passed: techChecks.hasAiKey,
        href: "/admin/settings",
        actionLabel: techChecks.hasAiKey ? "Settings" : "Add API Key",
      },
    ];
  }, [audit, techChecks, connectedApiCount, connectors.length, listingMetrics]);

  const passedChecklistCount = checklistItems.filter((c) => c.passed).length;

  const handleRunLiveProbe = async (customQ?: string, promptRecordId?: string) => {
    const q = customQ || probeQuery;
    if (!q.trim()) return;
    setIsProbing(true);
    const targetStoreId = isAllStores ? 1 : selectedStoreId;
    const res = await probeLiveAiVisibilityAction(q.trim(), targetStoreId, promptRecordId);
    setProbeResult(res);

    if (res.success && promptRecordId) {
      setPrompts((prev) =>
        prev.map((p) =>
          p.id === promptRecordId
            ? {
                ...p,
                verifiedStatus: res.cited ? "Cited" : "Not Cited",
                expectedCitation: `Live API (${res.engine})`,
              }
            : p
        )
      );
    }

    if (res.success) {
      setNoticeBanner({
        tone: res.cited ? "success" : "warning",
        text: `Live probe (${res.engine}): SmartFoneDoctor ${
          res.cited ? "was CITED in response." : "was NOT cited in this unprimed query."
        }`,
      });
    } else {
      setNoticeBanner({
        tone: res.needsApiKey ? "warning" : "error",
        text: res.error || "Live AI probe failed.",
      });
    }
    setIsProbing(false);
  };

  const handleSaveKgEntity = async () => {
    setIsSavingKg(true);
    const urls = kgSameAsText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await updateKnowledgeGraphEntityAction({
      wikidataId: kgWikidata.trim(),
      googleKnowledgeGraphId: kgGoogleId.trim(),
      sameAsUrls: urls,
    });
    if (res.success) {
      setNoticeBanner({
        tone: "success",
        text: "Saved the brand profile links.",
      });
      void runLiveAudit(false);
    } else {
      setNoticeBanner({
        tone: "error",
        text: res.error || "Failed to update Knowledge Graph entity.",
      });
    }
    setIsSavingKg(false);
  };

  const handleAddNeighborhood = async () => {
    if (!newNeighborName.trim()) return;
    const storeTargetId = isAllStores ? 1 : selectedStoreId;
    const zips = newNeighborZips
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const landmarks = newNeighborLandmarks
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await upsertGeoNeighborhoodAction({
      storeId: storeTargetId,
      name: newNeighborName.trim(),
      type: newNeighborType,
      radius: newNeighborRadius,
      zipCodes: zips,
      keyLandmarks: landmarks,
      status: "Active",
    });

    if (res.success && res.neighborhood) {
      setNeighborhoods((prev) => [...prev, res.neighborhood as GeoNeighborhood]);
      setNewNeighborName("");
      setNewNeighborZips("");
      setNewNeighborLandmarks("");
      setShowNeighborForm(false);
      setNoticeBanner({
        tone: "success",
        text: `Saved ${res.neighborhood.name}.`,
      });
    }
  };

  const handleDeleteNeighborhood = async (id: string) => {
    const target = neighborhoods.find((n) => n.id === id);
    setNeighborhoods((prev) => prev.filter((n) => n.id !== id));
    await deleteGeoNeighborhoodAction(id);
    setNoticeBanner({
      tone: "warning",
      text: `Removed "${target?.name ?? "geo-target"}" from active targets.`,
    });
  };

  const handleAddGuardrail = async () => {
    if (!newGuardTopic.trim() || !newGuardClaim.trim() || !newGuardAnswer.trim()) return;
    const sources = newGuardSources
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await upsertAeoBrandGuardrailAction({
      topic: newGuardTopic.trim(),
      claim: newGuardClaim.trim(),
      canonicalAnswer: newGuardAnswer.trim(),
      sourcesVerified: sources,
      status: "Published to llms.txt",
    });

    if (res.success && res.guardrail) {
      setGuardrails((prev) => [...prev, res.guardrail as BrandTruthGuardrail]);
      setNewGuardTopic("");
      setNewGuardClaim("");
      setNewGuardAnswer("");
      setShowGuardForm(false);
      setNoticeBanner({
        tone: "success",
        text: `Saved "${res.guardrail.topic}". It now appears in /llms.txt.`,
      });
    }
  };

  const handleDeleteGuardrail = async (id: string) => {
    const target = guardrails.find((g) => g.id === id);
    setGuardrails((prev) => prev.filter((g) => g.id !== id));
    await deleteAeoBrandGuardrailAction(id);
    setNoticeBanner({
      tone: "warning",
      text: `Removed guardrail "${target?.topic ?? "fact"}".`,
    });
  };

  const handleSaveCustomPrompt = async () => {
    if (!newPromptText.trim()) return;
    setIsAddingPrompt(true);
    const res = await upsertAeoSimulatedPromptAction({
      queryTemplate: newPromptText.trim(),
      intent: "Custom buyer query",
      category: promptCategory === "All" ? "Screen repair" : promptCategory,
      verifiedStatus: "Not Probed",
      storeId: isAllStores ? 1 : selectedStoreId,
    });
    if (res.success && res.prompt) {
      setPrompts((prev) => [res.prompt as TrackedPrompt, ...prev]);
      setNewPromptText("");
      setNoticeBanner({
        tone: "success",
        text: "Question added.",
      });
    }
    setIsAddingPrompt(false);
  };

  // Record a manual check (the admin asked ChatGPT/Perplexity/Google themselves).
  const handleMarkPrompt = async (id: string, status: "Cited" | "Not Cited") => {
    const original = prompts.find((x) => x.id === id);
    if (!original) return;
    const next = original.verifiedStatus === status ? "Not Probed" : status;
    setPrompts((prev) => prev.map((x) => (x.id === id ? { ...x, verifiedStatus: next } : x)));
    const res = await upsertAeoSimulatedPromptAction({
      id,
      queryTemplate: original.queryTemplate,
      intent: original.intent,
      category: original.category,
      expectedCitation: original.expectedCitation,
      verifiedStatus: next,
      storeId: original.storeId ?? 1,
    });
    if (!res.success) {
      setPrompts((prev) => prev.map((x) => (x.id === id ? original : x)));
      setNoticeBanner({ tone: "error", text: "Couldn't save that result. Try again." });
    }
  };

  const checkedCount = prompts.filter((x) => x.verifiedStatus === "Cited" || x.verifiedStatus === "Not Cited").length;
  const citedCount = prompts.filter((x) => x.verifiedStatus === "Cited").length;

  const handleDeletePrompt = async (id: string) => {
    setPrompts((prev) => prev.filter((p) => p.id !== id));
    await deleteAeoSimulatedPromptAction(id);
  };

  const resolvedPrompts = useMemo(() => {
    return prompts.map((p, index) => {
      const effectiveStoreId = isAllStores
        ? p.storeId ?? ((index % 3) + 1)
        : p.storeId ?? selectedStoreId;
      const geo = STORE_GEO_CONTEXT[effectiveStoreId] ?? STORE_GEO_CONTEXT[1];
      const storeObj = stores.find((s) => s.id === effectiveStoreId) ?? stores[0];
      const query = p.queryTemplate
        .replace("{landmark}", geo.landmark)
        .replace("{neighborhood}", geo.neighborhood)
        .replace("{street}", geo.street)
        .replace("{zip}", geo.zip);

      return {
        ...p,
        effectiveStoreId,
        storeObj,
        query,
      };
    });
  }, [prompts, isAllStores, selectedStoreId, stores]);

  const filteredPrompts = useMemo(() => {
    if (promptCategory === "All") return resolvedPrompts;
    return resolvedPrompts.filter((p) => p.category === promptCategory);
  }, [resolvedPrompts, promptCategory]);

  const unclaimedCatalogTargets = useMemo(() => {
    return CATALOG_DIRECTORIES.filter(
      (cat) => !directories.some((d) => d.id === cat.id)
    ).slice(0, 3);
  }, [directories]);

  const fallbackJsonLd = useMemo(() => {
    const sameAsUrls = [
      ...directories.map((d) => d.stores[selectedStoreId]?.url).filter(Boolean),
      ...kgSameAsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
    ];
    return JSON.stringify(
      {
        "@context": "https://schema.org",
        "@type": ["LocalBusiness", "ElectronicsStore"],
        "@id": `https://smartfonedoctor.com/#store-${selectedStore.id}`,
        name: "Smart Fone Doctor",
        branchCode: `PHL-0${selectedStore.id}`,
        address: {
          "@type": "PostalAddress",
          streetAddress: selectedStore.address,
          addressLocality: "Philadelphia",
          addressRegion: "PA",
          postalCode: selectedStore.cityStateZip.split(" ").pop(),
          addressCountry: "US",
        },
        telephone: selectedStore.phone,
        sameAs: Array.from(new Set(sameAsUrls)),
      },
      null,
      2
    );
  }, [directories, selectedStore, selectedStoreId, kgSameAsText]);

  const displayedJsonLd = audit?.schema.sampleJsonLd || fallbackJsonLd;
  const displayedLlmsTxt =
    audit?.llmsTxt.content || "Use “Re-check site” to load the live /llms.txt.";
  const displayedRobotsTxt =
    audit?.robots.content || "Use “Re-check site” to load the live /robots.txt.";

  const copyCode = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="flex-1 min-w-0 w-full px-4 sm:px-6 py-5 flex flex-col gap-5 overflow-x-hidden">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-[20px] font-semibold text-[#111111] tracking-tight">
              AI search visibility
              <span className="ml-2 text-[12px] font-normal text-[#5f6368]">
                · {isAllStores ? "All locations" : storeShortName}
              </span>
            </h1>
            <p className="text-[13px] text-[#5f6368] mt-0.5">
              Whether ChatGPT, Gemini, Perplexity and Google can find, read and recommend the shop.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void runLiveAudit(true)}
            disabled={isScanning}
            className="h-[30px] px-3 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60 shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{isScanning ? "Checking site…" : "Re-check site"}</span>
          </button>
        </div>

        <nav
          aria-label="AI visibility sections"
          className="flex items-center gap-6 border-b border-[#e5e7eb] overflow-x-auto overflow-y-hidden no-scrollbar"
        >
          {[
            {
              key: "overview" as AiTab,
              label: "Overview",
              count: checklistItems.length - passedChecklistCount,
            },
            {
              key: "neighborhoods" as AiTab,
              label: "Neighborhoods",
              count: (isAllStores
                ? neighborhoods
                : neighborhoods.filter((n) => n.storeId === selectedStoreId)
              ).length,
            },
            { key: "schema-crawlers" as AiTab, label: "Schema & crawlers" },
            { key: "guardrails" as AiTab, label: "Brand facts", count: guardrails.length },
          ].map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                aria-current={isActive ? "page" : undefined}
                className={`py-2 text-[13px] border-b-2 -mb-px transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? "border-[#111111] text-[#111111] font-semibold"
                    : "border-transparent text-[#5f6368] hover:text-[#111111]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="text-[11px] px-1.5 rounded-full bg-[#f3f4f6] text-[#5f6368] tabular-nums">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {noticeBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-[6px] px-3.5 py-2 flex items-center justify-between gap-3 text-[12px] border ${
            noticeBanner.tone === "success"
              ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#166534]"
              : noticeBanner.tone === "warning"
              ? "bg-[#fffbeb] border-[#fde68a] text-[#92400e]"
              : "bg-[#fef2f2] border-[#fecaca] text-[#991b1b]"
          }`}
        >
          <span>{noticeBanner.text}</span>
          <button
            type="button"
            onClick={() => setNoticeBanner(null)}
            aria-label="Dismiss notice"
            className="p-0.5 cursor-pointer shrink-0 hover:opacity-75"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Summary: four plain-language answers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "AI crawlers can read the site",
            value: audit ? `${techChecks.passedTechCount}/${techChecks.totalTechCount}` : "—",
            sub: audit
              ? techChecks.passedTechCount === techChecks.totalTechCount
                ? "All checks pass"
                : "Some checks need attention"
              : "Checking…",
            good: audit ? techChecks.passedTechCount === techChecks.totalTechCount : null,
          },
          {
            label: "Pages in the sitemap",
            value: audit ? `${audit.sitemap.urlCount}` : "—",
            sub: audit
              ? audit.llmsTxt.ok
                ? "llms.txt is live"
                : `llms.txt returned ${audit.llmsTxt.status || "no response"}`
              : "Checking…",
            good: audit ? audit.llmsTxt.ok : null,
          },
          {
            label: "Directory listings claimed",
            value: listingsLoading ? "—" : `${listingMetrics.synced}/${listingMetrics.total}`,
            sub: `${connectedApiCount} of ${connectors.length} APIs connected`,
            good: listingsLoading ? null : listingMetrics.synced === listingMetrics.total,
          },
          {
            label: "Structured data types",
            value: audit ? `${audit.schema.types.length}` : "—",
            sub: techChecks.hasAiKey ? "AI probe ready" : "Probe uses manual checks",
            good: audit ? audit.schema.types.length > 0 : null,
          },
        ].map((card) => (
          <div key={card.label} className="bg-white border border-[#e8e8e8] rounded-[8px] p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-[#5f6368]">{card.label}</span>
            <span className="text-[24px] font-semibold text-[#111111] tabular-nums leading-none">{card.value}</span>
            <span
              className={`text-[11px] ${
                card.good === null ? "text-[#5f6368]" : card.good ? "text-[#15803d]" : "text-[#b45309]"
              }`}
            >
              {card.sub}
            </span>
          </div>
        ))}
      </div>

      {/* ===================================================================
          TAB 1: LIVE AUDIT & PROBES
      =================================================================== */}
      {activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          {/* A. LIVE TECHNICAL & API READINESS CHECKLIST */}
          <section
            aria-label="Live technical and API readiness checklist"
            className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex flex-wrap items-center justify-between gap-2 bg-white">
              <div className="flex items-center gap-2.5">
                <h2 className="text-[14px] font-semibold text-[#111111]">
                  Readiness checklist
                </h2>
                <span className="text-xs text-[#5f6368] tabular-nums font-medium">
                  · {passedChecklistCount} of {checklistItems.length} verified
                </span>
              </div>

              <button
                type="button"
                onClick={() => void runLiveAudit(true)}
                disabled={isScanning}
                className="h-7 px-3.5 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold inline-flex items-center gap-1.5  transition-all cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3 h-3 ${isScanning ? "animate-spin" : ""}`} />
                <span>Re-check</span>
              </button>
            </div>

            <div className="divide-y divide-[#f2f2f2]">
              {checklistItems.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    {item.passed ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[#111111] shrink-0 mt-0.5 sm:mt-0"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="w-4 h-4 text-amber-500 shrink-0 mt-0.5 sm:mt-0"
                        aria-hidden="true"
                      />
                    )}

                    <div className="min-w-0 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5">
                      <span
                        className={`text-sm font-medium truncate ${
                          item.passed ? "text-slate-700" : "text-[#111111] font-semibold"
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="hidden sm:inline text-slate-300">·</span>
                      <span className="text-xs text-[#5f6368] truncate">{item.detail}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0 pl-7 sm:pl-0">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-[#5f6368] text-[11px] font-medium">
                      {item.engine}
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold tabular-nums ${
                        item.passed
                          ? "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {item.badge}
                    </span>

                    {item.href ? (
                      <Link
                        href={item.href}
                        target={item.href.endsWith(".xml") ? "_blank" : undefined}
                        className="h-7 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#111111] inline-flex items-center gap-1 transition-colors"
                      >
                        <span>{item.actionLabel}</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={item.onClick}
                        className="h-7 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#111111] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>{item.actionLabel}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* B. 2-COLUMN LIVE SITE TELEMETRY + REAL DIRECTORY FEEDS */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left: Live Site Crawler & Schema Telemetry */}
            <section
              aria-label="Live site crawler and schema telemetry"
              className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex items-center justify-between bg-white">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#111111]">
                      What AI crawlers see
                    </h2>
                    <p className="text-xs text-[#5f6368] font-medium">
                      Real HTTP checks against {audit?.siteUrl || "smartfonedoctor.com"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("schema-crawlers")}
                    className="text-xs font-semibold text-[#111111] hover:underline cursor-pointer shrink-0"
                  >
                    Inspect files →
                  </button>
                </div>

                <div className="p-5 flex flex-col gap-4">
                  {/* Live Endpoints Status Grid */}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-[6px] bg-slate-50 border border-[#f2f2f2]">
                      <div className="text-[#5f6368] font-medium">/robots.txt</div>
                      <div className="mt-1 font-bold text-[#111111] tabular-nums">
                        {audit ? `HTTP ${audit.robots.status || "Err"}` : "Checking…"} ·{" "}
                        {audit?.robots.allowedBots.length ?? 0} AI bots
                      </div>
                    </div>
                    <div className="p-3 rounded-[6px] bg-slate-50 border border-[#f2f2f2]">
                      <div className="text-[#5f6368] font-medium">/sitemap.xml</div>
                      <div className="mt-1 font-bold text-[#111111] tabular-nums">
                        {audit ? `HTTP ${audit.sitemap.status || "Err"}` : "Checking…"} ·{" "}
                        {audit?.sitemap.urlCount ?? 0} URLs
                      </div>
                    </div>
                    <div className="p-3 rounded-[6px] bg-slate-50 border border-[#f2f2f2]">
                      <div className="text-[#5f6368] font-medium">/llms.txt</div>
                      <div className="mt-1 font-bold text-[#111111] tabular-nums">
                        {audit ? `HTTP ${audit.llmsTxt.status || "Err"}` : "Checking…"} ·{" "}
                        {audit?.llmsTxt.bytes.toLocaleString() ?? 0} B
                      </div>
                    </div>
                    <div className="p-3 rounded-[6px] bg-slate-50 border border-[#f2f2f2]">
                      <div className="text-[#5f6368] font-medium">/llms-full.txt</div>
                      <div className="mt-1 font-bold text-[#111111] tabular-nums">
                        {audit ? `HTTP ${audit.llmsFullTxt.status || "Err"}` : "Checking…"} ·{" "}
                        {audit?.llmsFullTxt.bytes.toLocaleString() ?? 0} B
                      </div>
                    </div>
                  </div>

                  {/* Allowed AI Bots */}
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 block mb-2">
                      Permitted AI Crawlers in /robots.txt
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CORE_AI_BOTS.map((bot) => {
                        const allowed = audit?.robots.allowedBots.includes(bot);
                        return (
                          <span
                            key={bot}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              allowed
                                ? "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]"
                                : "bg-slate-50 text-[#5f6368] border-slate-200"
                            }`}
                          >
                            {bot} {allowed ? "✓" : "—"}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live JSON-LD Types */}
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400 block mb-2">
                      Live JSON-LD @type Schemas Detected
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {audit?.schema.types.length ? (
                        audit.schema.types.map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-mono font-semibold"
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#5f6368]">
                          {audit ? "No JSON-LD parsed from live response" : "Inspecting live HTML…"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50/80 border-t border-[#f2f2f2] flex items-center justify-between text-xs text-[#5f6368]">
                <span>
                  {neighborhoods.length} neighborhoods · {guardrails.length} brand facts
                </span>
                <span className="font-mono text-[11px] text-[#5f6368]">
                  {audit ? new Date(audit.checkedAt).toLocaleTimeString() : "Pending"}
                </span>
              </div>
            </section>

            {/* Right: Real Directory Citation Feeds */}
            <section
              aria-label="Directory citation feeds from PostgreSQL"
              className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex items-center justify-between bg-white">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#111111]">
                      Directory listings AI reads
                    </h2>
                    <p className="text-xs text-[#5f6368] font-medium">
                      Listings AI assistants read ({isAllStores ? "all stores" : storeShortName})
                    </p>
                  </div>
                  <Link
                    href="/admin/listings"
                    className="text-xs font-semibold text-[#111111] hover:underline shrink-0"
                  >
                    All {directories.length} directories →
                  </Link>
                </div>

                <div className="p-5 flex flex-col gap-4">
                  {[
                    {
                      id: "gmb",
                      label: "Google Business Profile",
                      feeds: ["Gemini", "Perplexity"],
                    },
                    {
                      id: "bing",
                      label: "Bing Places",
                      feeds: ["ChatGPT Search", "Copilot"],
                    },
                    {
                      id: "yelp",
                      label: "Yelp for Business",
                      feeds: ["ChatGPT", "Perplexity", "Siri"],
                    },
                    {
                      id: "apple",
                      label: "Apple Business Connect",
                      feeds: ["Apple Siri", "Spotlight"],
                    },
                    {
                      id: "facebook",
                      label: "Facebook Business Page",
                      feeds: ["Meta AI"],
                    },
                  ].map((item) => {
                    const { score, status } = getDirScore(
                      item.id,
                      isAllStores ? undefined : selectedStoreId
                    );
                    return (
                      <div key={item.id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="font-semibold text-slate-800 truncate">
                              {item.label}
                            </span>
                            {item.feeds.map((f) => (
                              <span
                                key={f}
                                className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-slate-100 text-[#5f6368] text-[10px] font-medium"
                              >
                                {f}
                              </span>
                            ))}
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums shrink-0 ${
                              score >= 95
                                ? "text-[#111111]"
                                : score >= 70
                                ? "text-amber-700"
                                : "text-[#5f6368]"
                            }`}
                          >
                            {score > 0 ? `${score}% (${status})` : "Not synced (0%)"}
                          </span>
                        </div>

                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              score >= 95
                                ? "bg-[#15803d]"
                                : score >= 70
                                ? "bg-amber-500"
                                : "bg-slate-300"
                            }`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="px-5 py-3 bg-slate-50/80 border-t border-[#f2f2f2] flex items-center justify-between text-xs text-[#5f6368]">
                <span>
                  {connectedApiCount} of {connectors.length} directory APIs configured
                </span>
                <Link
                  href="/admin/listings/api-sync"
                  className="font-semibold text-[#111111] hover:underline"
                >
                  API connections →
                </Link>
              </div>
            </section>
          </div>

          {/* Related work lives on its own screens; link instead of duplicating it here */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                href: "/admin/local-seo/posts",
                title: "Google Business posts",
                body: "Fresh posts and offers are one of the signals Gemini and Google read.",
              },
              {
                href: "/admin/listings/catalog",
                title: "Claim missing listings",
                body: `${listingMetrics.total - listingMetrics.synced} directories still to claim. Assistants cite these.`,
              },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="bg-white border border-[#e8e8e8] rounded-[8px] px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors"
              >
                <span className="min-w-0">
                  <span className="block text-[13px] font-medium text-[#111111]">{l.title}</span>
                  <span className="block text-[12px] text-[#5f6368]">{l.body}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#9ca3af] shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>

          {/* Are assistants recommending us? Works with or without an AI API key. */}
          <section aria-label="AI assistant checks" className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#111111]">
                  Are assistants recommending us?
                  <span className="ml-2 text-[12px] font-normal text-[#5f6368] tabular-nums">
                    {citedCount} of {checkedCount} checked mention us
                  </span>
                </h2>
                <p className="text-[12px] text-[#5f6368]">
                  Ask each question the way a customer would, then record whether SmartFoneDoctor came up.
                </p>
              </div>
              {!techChecks.hasAiKey && (
                <Link
                  href="/settings"
                  className="text-[12px] text-[#5f6368] hover:text-[#111111] underline underline-offset-2 shrink-0"
                >
                  Add an AI key to run these automatically
                </Link>
              )}
            </div>

            <div className="px-4 py-3 border-b border-[#f2f2f2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {["All", "Screen repair", "Console HDMI", "Battery & port", "Open hours"].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPromptCategory(cat)}
                    className={`h-[26px] px-2.5 rounded-[5px] text-[12px] transition-colors cursor-pointer ${
                      promptCategory === cat
                        ? "bg-[#eeeeee] text-[#111111] font-medium"
                        : "text-[#5f6368] hover:text-[#111111]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSaveCustomPrompt();
                }}
              >
                <input
                  type="text"
                  value={newPromptText}
                  onChange={(e) => setNewPromptText(e.target.value)}
                  placeholder="Add a customer question…"
                  aria-label="New question to track"
                  className="h-[30px] w-64 max-w-full px-2.5 rounded-[6px] border border-[#d1d5db] text-[12px] bg-white focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="submit"
                  disabled={isAddingPrompt || !newPromptText.trim()}
                  className="h-[30px] px-3 rounded-[6px] border border-[#d1d5db] bg-white hover:bg-[#f9fafb] text-[12px] font-medium text-[#111111] cursor-pointer disabled:opacity-50"
                >
                  Add
                </button>
              </form>
            </div>

            {techChecks.hasAiKey && (
              <div className="px-4 py-3 border-b border-[#f2f2f2] flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={probeQuery}
                  onChange={(e) => setProbeQuery(e.target.value)}
                  placeholder="Ask any question, e.g. same-day iPhone screen repair near 52nd St"
                  aria-label="Question to ask the AI"
                  className="flex-1 h-[32px] px-2.5 rounded-[6px] border border-[#d1d5db] text-[13px] bg-white focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={() => void handleRunLiveProbe()}
                  disabled={isProbing}
                  className="h-[32px] px-3 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isProbing ? "animate-spin" : ""}`} aria-hidden="true" />
                  {isProbing
                    ? "Asking…"
                    : `Ask ${audit?.aiProviders.geminiConfigured ? "Gemini" : "OpenAI"}`}
                </button>
              </div>
            )}

            {probeResult && (
              <div className="px-4 py-3 border-b border-[#f2f2f2] flex flex-col gap-2">
                {probeResult.success ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <span className={probeResult.cited ? "text-[#15803d] font-medium" : "text-[#b45309] font-medium"}>
                        {probeResult.cited ? "Mentioned" : "Not mentioned"} · {probeResult.citationRank}
                      </span>
                      <span className="text-[#5f6368]">
                        {probeResult.engine} · {probeResult.verifiedAt}
                      </span>
                    </div>
                    <p className="p-3 rounded-[6px] bg-[#f9fafb] border border-[#eeeeee] text-[13px] text-[#111111] leading-relaxed whitespace-pre-wrap">
                      {probeResult.generatedAnswer}
                    </p>
                    {probeResult.sourcesReferenced.length > 0 && (
                      <p className="text-[12px] text-[#5f6368]">
                        Sources: {probeResult.sourcesReferenced.join(", ")}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-[12px] text-[#92400e]">
                    {probeResult.citationRank}: {probeResult.error}
                  </p>
                )}
              </div>
            )}

            {filteredPrompts.length === 0 ? (
              <div className="px-4 py-8 text-center text-[13px] text-[#5f6368]">
                {isLoadingDb ? "Loading questions…" : "No questions in this category yet."}
              </div>
            ) : (
              <ul className="divide-y divide-[#f2f2f2]">
                {filteredPrompts.map((p) => {
                  const q = encodeURIComponent(p.query);
                  const status = p.verifiedStatus;
                  const askLink =
                    "h-[26px] px-2 rounded-[5px] text-[12px] text-[#5f6368] hover:text-[#111111] hover:bg-[#f3f4f6] inline-flex items-center gap-1";
                  return (
                    <li key={p.id} className="px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13px] text-[#111111]">&ldquo;{p.query}&rdquo;</p>
                        <p className="text-[12px] text-[#5f6368]">
                          {p.category} ·{" "}
                          <span
                            className={
                              status === "Cited"
                                ? "text-[#15803d]"
                                : status === "Not Cited"
                                ? "text-[#b45309]"
                                : ""
                            }
                          >
                            {status === "Cited"
                              ? "Mentions us"
                              : status === "Not Cited"
                              ? "Doesn't mention us"
                              : "Not checked yet"}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1 shrink-0">
                        <a href={`https://chatgpt.com/?q=${q}`} target="_blank" rel="noreferrer" className={askLink}>
                          ChatGPT <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                        <a href={`https://www.perplexity.ai/search?q=${q}`} target="_blank" rel="noreferrer" className={askLink}>
                          Perplexity <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                        <a href={`https://www.google.com/search?q=${q}`} target="_blank" rel="noreferrer" className={askLink}>
                          Google <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                        {techChecks.hasAiKey && (
                          <button
                            type="button"
                            onClick={() => {
                              setProbeQuery(p.query);
                              void handleRunLiveProbe(p.query, p.id);
                            }}
                            className={`${askLink} cursor-pointer`}
                          >
                            <RefreshCw className="w-3 h-3" aria-hidden="true" /> Run
                          </button>
                        )}
                        <span className="w-px h-4 bg-[#e5e7eb] mx-1" aria-hidden="true" />
                        <button
                          type="button"
                          aria-pressed={status === "Cited"}
                          onClick={() => void handleMarkPrompt(p.id, "Cited")}
                          className={`h-[26px] px-2 rounded-[5px] text-[12px] cursor-pointer border ${
                            status === "Cited"
                              ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d] font-medium"
                              : "border-[#e5e7eb] text-[#5f6368] hover:text-[#111111]"
                          }`}
                        >
                          Mentioned
                        </button>
                        <button
                          type="button"
                          aria-pressed={status === "Not Cited"}
                          onClick={() => void handleMarkPrompt(p.id, "Not Cited")}
                          className={`h-[26px] px-2 rounded-[5px] text-[12px] cursor-pointer border ${
                            status === "Not Cited"
                              ? "bg-[#fffbeb] border-[#fde68a] text-[#92400e] font-medium"
                              : "border-[#e5e7eb] text-[#5f6368] hover:text-[#111111]"
                          }`}
                        >
                          Not mentioned
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeletePrompt(p.id)}
                          aria-label="Delete question"
                          className="p-1 text-[#9ca3af] hover:text-[#b91c1c] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================
          TAB 2: MICRO-NEIGHBORHOODS & GEO-FENCES
      =================================================================== */}
      {activeTab === "neighborhoods" && (
        <section
          aria-label="Micro-neighborhoods and campus geo-targets"
          className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden flex flex-col gap-0"
        >
          <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div>
              <h2 className="text-[14px] font-semibold text-[#111111]">
                Philadelphia Micro-Neighborhoods &amp; Campus Geo-Fences
              </h2>
              <p className="text-xs text-[#5f6368] font-medium">
                Areas we serve. Listed in /llms.txt so assistants match the shop to local searches.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNeighborForm(!showNeighborForm)}
              className="h-8 px-3.5 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-all  shrink-0"
            >
              <span>{showNeighborForm ? "Cancel" : "+ Add Geo-Target"}</span>
            </button>
          </div>

          {showNeighborForm && (
            <div className="p-5 bg-slate-50/80 border-b border-[#f2f2f2] flex flex-col gap-3.5">
              <span className="text-xs font-bold text-slate-800">
                Target new Philadelphia neighborhood or campus
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="text"
                  placeholder="Target Name (e.g. Spruce Hill)"
                  value={newNeighborName}
                  onChange={(e) => setNewNeighborName(e.target.value)}
                  className="h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
                <select
                  value={newNeighborType}
                  onChange={(e) =>
                    setNewNeighborType(e.target.value as GeoNeighborhood["type"])
                  }
                  className="h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                >
                  <option value="Neighborhood">Neighborhood</option>
                  <option value="Campus">Campus</option>
                  <option value="Commercial Corridor">Commercial Corridor</option>
                  <option value="Transit Hub">Transit Hub</option>
                </select>
                <input
                  type="text"
                  placeholder="Radius (e.g. 2.5 mi)"
                  value={newNeighborRadius}
                  onChange={(e) => setNewNeighborRadius(e.target.value)}
                  className="h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
                <input
                  type="text"
                  placeholder="Zip Codes (comma separated, e.g. 19104, 19139)"
                  value={newNeighborZips}
                  onChange={(e) => setNewNeighborZips(e.target.value)}
                  className="h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Key Landmarks (e.g. Clark Park, 40th St Station)"
                  value={newNeighborLandmarks}
                  onChange={(e) => setNewNeighborLandmarks(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
                <button
                  type="button"
                  onClick={() => void handleAddNeighborhood()}
                  className="h-9 px-4 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold cursor-pointer  shrink-0 transition-all"
                >
                  Save target
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-[13px]">
              <thead>
                <tr className="border-b border-[#f2f2f2] bg-slate-50/70 text-xs text-[#5f6368] font-semibold">
                  <th className="py-3 px-5">Geo-Target</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Serviced Store</th>
                  <th className="py-3 px-3">Radius</th>
                  <th className="py-3 px-3">Zip Codes</th>
                  <th className="py-3 px-3">Key Landmarks</th>
                  <th className="py-3 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f2f2]">
                {(isAllStores
                  ? neighborhoods
                  : neighborhoods.filter((n) => n.storeId === selectedStoreId)
                ).map((n) => {
                  const stName =
                    stores
                      .find((s) => s.id === n.storeId)
                      ?.name.replace("SmartFoneDoctor - ", "") || storeShortName;
                  return (
                    <tr key={n.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-5 font-bold text-[#111111]">{n.name}</td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[#5f6368] text-[11px] font-medium">
                          {n.type}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#5f6368] text-xs font-medium">{stName}</td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-800 font-medium">
                        {n.radius}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {n.zipCodes.map((z) => (
                            <span
                              key={z}
                              className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-mono text-[11px] text-slate-700"
                            >
                              {z}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-[#5f6368] max-w-[240px] truncate font-medium">
                        {n.keyLandmarks.join(" · ")}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] bg-[#f3f4f6] px-2.5 py-0.5 rounded-full border border-[#e5e7eb]">
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>{n.status}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleDeleteNeighborhood(n.id)}
                            aria-label={`Delete ${n.name}`}
                            className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ===================================================================
          TAB 3: SCHEMA & LIVE AI CRAWLER FILES
      =================================================================== */}
      {activeTab === "schema-crawlers" && (
        <section
          aria-label="Schema and crawler directives"
          className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: "jsonld" as StudioArtifact, label: "1. Live JSON-LD Schema" },
                { id: "llms" as StudioArtifact, label: "2. Live /llms.txt" },
                { id: "robots" as StudioArtifact, label: "3. Live /robots.txt" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveArtifact(item.id)}
                  className={`h-8 px-3.5 rounded-[6px] text-xs font-semibold cursor-pointer transition-all ${
                    activeArtifact === item.id
                      ? "bg-[#111111] text-white "
                      : "bg-slate-100 text-[#5f6368] hover:text-[#111111] hover:bg-slate-200/60"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void runLiveAudit(true)}
                disabled={isScanning}
                className="h-8 px-4 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all  disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? "animate-spin" : ""}`} />
                <span>{isScanning ? "Checking…" : "Re-check site"}</span>
              </button>
            </div>
          </div>

          {activeArtifact === "jsonld" && (
            <div className="p-5 flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#111111]">
                    {audit?.schema.sampleJsonLd
                      ? "Live JSON-LD Extracted from smartfonedoctor.com"
                      : `Generated Store JSON-LD (${storeShortName})`}
                  </h3>
                  <p className="text-xs text-[#5f6368] font-medium">
                    Detected @types: {audit?.schema.types.join(", ") || "Pending live check"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => copyCode("jsonld", displayedJsonLd)}
                  className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#111111] inline-flex items-center gap-1.5 cursor-pointer transition-colors self-start sm:self-auto"
                >
                  {copiedKey === "jsonld" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#111111]" aria-hidden="true" />
                      <span className="text-[#111111]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                      <span>Copy JSON-LD</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-4 rounded-[6px] bg-slate-50 border border-[#e8e8e8] text-xs font-mono text-slate-800 overflow-x-auto leading-relaxed max-h-[420px]">
                {displayedJsonLd}
              </pre>
            </div>
          )}

          {activeArtifact === "llms" && (
            <div className="p-5 flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#111111]">
                    Live /llms.txt (HTTP {audit?.llmsTxt.status || "—"} ·{" "}
                    {audit?.llmsTxt.bytes.toLocaleString() ?? 0} bytes)
                  </h3>
                  <p className="text-xs text-[#5f6368] font-medium">
                    Fetched live from {audit?.siteUrl || "https://smartfonedoctor.com"}/llms.txt
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <a
                    href="/llms.txt"
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <span>Open live</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => copyCode("llms", displayedLlmsTxt)}
                    className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#111111] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copiedKey === "llms" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#111111]" aria-hidden="true" />
                        <span className="text-[#111111]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                        <span>Copy /llms.txt</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-4 rounded-[6px] bg-slate-50 border border-[#e8e8e8] text-xs font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[420px]">
                {displayedLlmsTxt}
              </pre>
            </div>
          )}

          {activeArtifact === "robots" && (
            <div className="p-5 flex flex-col gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold text-[#111111]">
                    Live /robots.txt (HTTP {audit?.robots.status || "—"})
                  </h3>
                  <p className="text-xs text-[#5f6368] font-medium">
                    Fetched live from {audit?.siteUrl || "https://smartfonedoctor.com"}/robots.txt
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <a
                    href="/robots.txt"
                    target="_blank"
                    rel="noreferrer"
                    className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <span>Open live</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => copyCode("robots", displayedRobotsTxt)}
                    className="h-8 px-3 rounded-[6px] border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 hover:text-[#111111] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {copiedKey === "robots" ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#111111]" aria-hidden="true" />
                        <span className="text-[#111111]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#5f6368]" aria-hidden="true" />
                        <span>Copy robots.txt</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-4 rounded-[6px] bg-slate-50 border border-[#e8e8e8] text-xs font-mono text-slate-800 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-[420px]">
                {displayedRobotsTxt}
              </pre>
            </div>
          )}

          {/* Knowledge Graph Entity Identifiers */}
          <div className="p-5 border-t border-[#f2f2f2] bg-slate-50/40 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111111]">
                  Knowledge Graph Entity Identifiers &amp; Canonical sameAs URLs
                </h3>
                <p className="text-xs text-[#5f6368] font-medium">
                  Real verified Wikidata / Google Knowledge Graph IDs &amp; canonical business links served in /llms.txt and schema.org
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleSaveKgEntity()}
                disabled={isSavingKg}
                className="h-8 px-4 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold cursor-pointer  transition-all disabled:opacity-60 shrink-0 self-start sm:self-auto"
              >
                {isSavingKg ? "Saving…" : "Save Knowledge Graph"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Wikidata Entity ID (optional)
                </label>
                <input
                  type="text"
                  value={kgWikidata}
                  onChange={(e) => setKgWikidata(e.target.value)}
                  placeholder="Leave blank if no real Wikidata Q-ID exists yet"
                  className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white font-mono focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Google Knowledge Graph ID (optional)
                </label>
                <input
                  type="text"
                  value={kgGoogleId}
                  onChange={(e) => setKgGoogleId(e.target.value)}
                  placeholder="Leave blank unless verified in Knowledge Graph Search API"
                  className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white font-mono focus:outline-none focus:border-[#111111]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Canonical SameAs URLs (One verified URL per line)
              </label>
              <textarea
                rows={3}
                value={kgSameAsText}
                onChange={(e) => setKgSameAsText(e.target.value)}
                placeholder="https://maps.google.com/?cid=...&#10;https://www.yelp.com/biz/..."
                className="w-full p-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white font-mono leading-relaxed focus:outline-none focus:border-[#111111]"
              />
            </div>
          </div>
        </section>
      )}

      {/* ===================================================================
          TAB 4: BRAND TRUTH & ANTI-HALLUCINATION GUARDRAILS
      =================================================================== */}
      {activeTab === "guardrails" && (
        <section
          aria-label="Brand truth and anti-hallucination guardrails"
          className="bg-white border border-[#e8e8e8] rounded-[8px] overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
            <div>
              <h2 className="text-[14px] font-semibold text-[#111111]">
                Brand Truth &amp; Anti-Hallucination Guardrails
              </h2>
              <p className="text-xs text-[#5f6368] font-medium">
                Facts assistants should get right about the shop. Published in /llms.txt.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-[#5f6368] font-semibold hidden sm:inline">
                {guardrails.length} canonical facts
              </span>
              <button
                type="button"
                onClick={() => setShowGuardForm(!showGuardForm)}
                className="h-8 px-3.5 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-all  shrink-0"
              >
                <span>{showGuardForm ? "Cancel" : "+ Add Guardrail"}</span>
              </button>
            </div>
          </div>

          {showGuardForm && (
            <div className="p-5 bg-slate-50/80 border-b border-[#f2f2f2] flex flex-col gap-3.5">
              <span className="text-xs font-bold text-slate-800">
                Add new canonical truth fact
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5f6368] mb-1">
                    Topic / Category
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Water Damage Diagnostics"
                    value={newGuardTopic}
                    onChange={(e) => setNewGuardTopic(e.target.value)}
                    className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5f6368] mb-1">
                    Verified Sources (comma separated)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Website, GBP, Service Menu"
                    value={newGuardSources}
                    onChange={(e) => setNewGuardSources(e.target.value)}
                    className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5f6368] mb-1">
                  Customer Query / Claim
                </label>
                <input
                  type="text"
                  placeholder="e.g. Does Smart Fone Doctor repair liquid damaged iPhones or laptops?"
                  value={newGuardClaim}
                  onChange={(e) => setNewGuardClaim(e.target.value)}
                  className="w-full h-9 px-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5f6368] mb-1">
                  Correct answer
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Yes, all 3 Philadelphia stores perform ultrasonic motherboard cleaning and diagnostics with same-day turnaround."
                  value={newGuardAnswer}
                  onChange={(e) => setNewGuardAnswer(e.target.value)}
                  className="w-full p-3 rounded-[6px] border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGuardForm(false)}
                  className="h-8 px-3.5 rounded-[6px] border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void handleAddGuardrail()}
                  className="h-8 px-4 rounded-[6px] bg-[#111111] hover:bg-[#222222] text-white text-xs font-semibold cursor-pointer  transition-all"
                >
                  Save guardrail
                </button>
              </div>
            </div>
          )}

          <div className="divide-y divide-[#f2f2f2]">
            {guardrails.map((g) => (
              <div
                key={g.id}
                className="p-5 flex flex-col gap-2 hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold text-[#111111]">{g.topic}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#f3f4f6] text-[#111111] text-[11px] font-semibold border border-[#e5e7eb]">
                      {g.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5">
                      {g.sourcesVerified.map((src) => (
                        <span
                          key={src}
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-[#5f6368]"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteGuardrail(g.id)}
                      aria-label={`Delete ${g.topic}`}
                      className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="text-xs sm:text-[13px]">
                  <p className="text-[#5f6368] italic font-medium">
                    &ldquo;{g.claim}&rdquo;
                  </p>
                  <p className="text-[#111111] font-medium mt-1 leading-relaxed">
                    {g.canonicalAnswer}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
