"use client";

import React, { useState, useEffect, useRef, Suspense, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  MapPin,
  Phone,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Check,
  Search,
  CheckCircle2,
  Calendar,
  Activity,
  HelpCircle,
  Star,
  Wrench,
} from "lucide-react";
import { JsonLd, buildBreadcrumbSchema } from "@/lib/schema";
import { submitLeadAction } from "@/actions/leads";
import { getStoreBranchesAction } from "@/actions/settings";
import { getPublicRepairCatalogAction } from "@/actions/repairCatalog";
import type { RepairCatalog } from "@/lib/pSeoEngine";
import {
  trackBookingCheckout,
  trackBookingIssueSelect,
  trackBookingLead,
  trackBookingStep,
} from "@/lib/analyticsDataLayer";

export interface WizardStore {
  id: number;
  name: string;
  address: string;
  phone: string;
  displayPhone: string;
}

// Step 1 Devices
const DEVICES = [
  {
    id: "smartphone",
    name: "Smartphone Repair",
    imageUrl:
      "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=300&auto=format&fit=crop&q=80",
  },
  {
    id: "tablet",
    name: "Tablet Repair",
    imageUrl:
      "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=300&auto=format&fit=crop&q=80",
  },
  {
    id: "console",
    name: "Game Console Repair",
    imageUrl:
      "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=300&auto=format&fit=crop&q=80",
  },
  {
    id: "computer",
    name: "Computer Repair",
    imageUrl:
      "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=300&auto=format&fit=crop&q=80",
  },
  {
    id: "other",
    name: "Other",
    imageUrl:
      "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=300&auto=format&fit=crop&q=80",
  },
];

// Step 2 Makes and Models
const MAKES_AND_MODELS: Record<string, Record<string, string[]>> = {
  smartphone: {
    Apple: [
      "iPhone 17e",
      "iPhone 17 Pro Max",
      "iPhone 17 Pro",
      "iPhone 17",
      "iPhone 16e",
      "iPhone 16 Pro Max",
      "iPhone 16 Pro",
      "iPhone 16 Plus",
      "iPhone 16",
      "iPhone 15 Pro Max",
      "iPhone 15 Pro",
      "iPhone 15 Plus",
      "iPhone 15",
      "iPhone 14 Pro Max",
      "iPhone 14 Pro",
      "iPhone 14",
      "iPhone 13 Pro Max",
      "iPhone 13 Pro",
      "iPhone 13",
      "iPhone 12 / 12 Pro",
      "iPhone 11",
    ],
    Samsung: [
      "Galaxy S25 Ultra",
      "Galaxy S25+ / S25",
      "Galaxy S24 Ultra",
      "Galaxy S24+ / S24",
      "Galaxy S23 Series",
      "Galaxy Z Fold 6 / 5",
      "Galaxy Z Flip 6 / 5",
      "Galaxy A Series",
    ],
    Google: [
      "Pixel 9 Pro XL",
      "Pixel 9 Pro / 9",
      "Pixel 8 Pro / 8",
      "Pixel 7 Pro / 7",
      "Pixel 6 Series",
      "Pixel 7a / 8a",
    ],
    Motorola: ["Moto G Stylus", "Moto G Power", "Motorola Edge", "Razr+"],
  },
  tablet: {
    Apple: [
      "iPad Pro 13 (M4)",
      "iPad Pro 11 (M4)",
      "iPad Air 13 / 11 (M2)",
      "iPad 10th Gen",
      "iPad Mini 6 / 7",
    ],
    Samsung: ["Galaxy Tab S9 Ultra", "Galaxy Tab S9 / S9+", "Galaxy Tab S8", "Galaxy Tab A9"],
    Microsoft: ["Surface Pro 10", "Surface Pro 9", "Surface Go 4"],
  },
  console: {
    Sony: ["PlayStation 5 Slim", "PlayStation 5", "PlayStation 4 Pro", "PlayStation 4"],
    Microsoft: ["Xbox Series X", "Xbox Series S", "Xbox One X"],
    Nintendo: ["Nintendo Switch OLED", "Nintendo Switch", "Nintendo Switch Lite"],
  },
  computer: {
    Apple: ["MacBook Pro 16 (M3)", "MacBook Pro 14 (M3)", "MacBook Air 15 / 13", "iMac 24"],
    Dell: ["XPS 15 / 13", "Inspiron Series", "Alienware Gaming"],
    HP: ["Spectre x360", "Envy Series", "Pavilion Series"],
    Lenovo: ["ThinkPad X1 Carbon", "Legion Gaming", "IdeaPad Series"],
  },
  other: {
    Apple: ["Apple Watch Ultra 2", "Apple Watch Series 10", "Apple Watch Series 9"],
    Samsung: ["Galaxy Watch Ultra", "Galaxy Watch 7", "Galaxy Watch 6"],
  },
};

// Step 3 Issues (Matching CPR Screenshot 2)
interface IssueItem {
  id: string;
  name: string;
  imageUrl?: string;
  isCustomIcon?: boolean;
}

const ISSUES_LIST: IssueItem[] = [
  {
    id: "screen",
    name: "Screen Damage",
    imageUrl:
      "https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "charging",
    name: "Charging Issues",
    imageUrl:
      "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "power_button",
    name: "Power Button Replacement",
    imageUrl:
      "https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "camera",
    name: "Rear Camera Lens Damage",
    imageUrl:
      "https://images.unsplash.com/photo-1512499617640-c74ae3a79d37?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "back_glass",
    name: "Back Housing / Glass Damage",
    imageUrl:
      "https://images.unsplash.com/photo-1580910051074-3eb694886505?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "battery",
    name: "Battery Issue",
    imageUrl:
      "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=160&auto=format&fit=crop&q=80",
  },
  {
    id: "other_issue",
    name: "Other",
  },
];

interface ScheduleRepairWizardProps {
  initialStores?: WizardStore[];
}

export function ScheduleRepairWizard({ initialStores }: ScheduleRepairWizardProps = {}) {
  const [dbStores, setDbStores] = useState<WizardStore[]>(initialStores ?? []);
  const [catalog, setCatalog] = useState<RepairCatalog | null>(null);

  useEffect(() => {
    let active = true;
    if (!(initialStores && initialStores.length > 0)) {
      getStoreBranchesAction()
        .then((res) => {
          if (!active || !res.success || !res.data) return;
          setDbStores(
            res.data.map((b) => ({
              id: b.id,
              name: b.name,
              address: `${b.address}, ${b.cityStateZip}`,
              phone: b.phone.replace(/\D/g, ""),
              displayPhone: b.phone,
            }))
          );
        })
        .catch(() => {});
    }
    getPublicRepairCatalogAction()
      .then((res) => {
        if (active && res.success && res.catalog) {
          setCatalog(res.catalog);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [initialStores]);

  const stores = dbStores;
  const searchParams = useSearchParams();
  const storeIdParam = Number(searchParams.get("store")) || 1;
  const store = stores.find((s) => s.id === storeIdParam) || stores[0] || null;

  // Resolve query parameters from pSEO and service pages
  const paramDevice = searchParams.get("device") || "";
  const paramMake = searchParams.get("make") || "";
  const paramModel = searchParams.get("model") || "";
  const paramIssue = searchParams.get("issue") || "";

  const initialCategory = useMemo(() => {
    const raw = paramDevice.toLowerCase();
    if (raw === "tablet" || raw.includes("ipad")) return "tablet";
    if (raw === "console" || raw.includes("ps5") || raw.includes("xbox") || raw.includes("switch")) return "console";
    if (raw === "computer" || raw.includes("mac") || raw.includes("laptop")) return "computer";
    if (raw === "other") return "other";
    return "smartphone";
  }, [paramDevice]);

  const initialMake = useMemo(() => {
    if (paramMake) return paramMake;
    const lowerModel = paramModel.toLowerCase();
    if (lowerModel.includes("iphone") || lowerModel.includes("macbook") || lowerModel.includes("ipad")) return "Apple";
    if (lowerModel.includes("galaxy") || lowerModel.includes("samsung")) return "Samsung";
    if (lowerModel.includes("pixel")) return "Google";
    if (lowerModel.includes("playstation") || lowerModel.includes("ps5")) return "Sony";
    if (lowerModel.includes("xbox")) return "Microsoft";
    if (lowerModel.includes("switch")) return "Nintendo";
    return "Apple";
  }, [paramMake, paramModel]);

  const initialModel = useMemo(() => {
    if (paramModel) return paramModel;
    return "iPhone 17e";
  }, [paramModel]);

  const initialIssues = useMemo(() => {
    if (!paramIssue) return ["screen"];
    const raw = paramIssue.toLowerCase();
    const mapped: string[] = [];
    if (raw.includes("screen") || raw.includes("glass") || raw.includes("oled") || raw.includes("display")) mapped.push("screen");
    if (raw.includes("battery")) mapped.push("battery");
    if (raw.includes("charging") || raw.includes("dock") || raw.includes("port")) mapped.push("charging");
    if (raw.includes("back") || raw.includes("housing")) mapped.push("back_glass");
    if (raw.includes("power") || raw.includes("button")) mapped.push("power_button");
    if (raw.includes("camera") || raw.includes("lens")) mapped.push("camera");
    if (raw.includes("water") || raw.includes("hdmi") || raw.includes("liquid") || raw.includes("soldering") || raw.includes("board")) mapped.push("other_issue");
    return mapped.length > 0 ? mapped : ["screen"];
  }, [paramIssue]);

  const initialStep = useMemo(() => {
    if (paramModel) return 3;
    if (paramDevice) return 2;
    return 1;
  }, [paramModel, paramDevice]);

  // Wizard Step: 1 = Device, 2 = Make & Model, 3 = Issues, 4 = Contact, 5 = Thank You
  const [currentStep, setCurrentStep] = useState<number>(initialStep);

  // Selections
  const [selectedDevice, setSelectedDevice] = useState<string>(initialCategory);
  const [selectedMake, setSelectedMake] = useState<string>(initialMake);
  const [selectedModel, setSelectedModel] = useState<string>(initialModel);
  const [modelDropdownOpen, setModelDropdownOpen] = useState<boolean>(false);
  const [modelSearch, setModelSearch] = useState<string>("");

  // Step 3 Selections (Multi-select)
  const [selectedIssues, setSelectedIssues] = useState<string[]>(initialIssues);

  const checkoutTrackedRef = useRef(false);
  useEffect(() => {
    if (!checkoutTrackedRef.current && currentStep === 4) {
      checkoutTrackedRef.current = true;
      trackBookingCheckout({
        step: 4,
        stepName: "contact_details",
        device: `${selectedMake} ${selectedModel}`,
        issue: selectedIssues.join(", ") || undefined,
        value: 99,
      });
    }
  }, [currentStep, selectedMake, selectedModel, selectedIssues]);

  // Step 4 Contact form
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [contactPref, setContactPref] = useState<"Call" | "Text" | "Email">("Call");
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedTicket, setConfirmedTicket] = useState<string | null>(null);

  // Sidebar toggle
  const [summaryOpen, setSummaryOpen] = useState(true);

  // Breadcrumb schema
  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Schedule Repair", url: "/schedule-repair" },
  ]);

  // Available makes & models (DB catalog first, fallback to MAKES_AND_MODELS)
  const makesAndModels = useMemo(() => {
    if (!catalog?.devices?.length) return MAKES_AND_MODELS;
    const grouped: Record<string, Record<string, string[]>> = { ...MAKES_AND_MODELS };
    for (const cat of ["smartphone", "tablet", "console", "computer"] as const) {
      const catDevs = catalog.devices.filter((d) => d.category === cat);
      if (catDevs.length === 0) continue;
      const byBrand: Record<string, string[]> = {};
      for (const dev of catDevs) {
        if (!byBrand[dev.brand]) byBrand[dev.brand] = [];
        if (!byBrand[dev.brand].includes(dev.name)) byBrand[dev.brand].push(dev.name);
      }
      grouped[cat] = byBrand;
    }
    return grouped;
  }, [catalog]);

  const availableMakes = useMemo(() => {
    const devMakes = makesAndModels[selectedDevice] || makesAndModels.smartphone;
    return Object.keys(devMakes);
  }, [makesAndModels, selectedDevice]);

  const availableModels = useMemo(() => {
    const devMakes = makesAndModels[selectedDevice] || makesAndModels.smartphone;
    return devMakes[selectedMake] || Object.values(devMakes)[0] || [];
  }, [makesAndModels, selectedDevice, selectedMake]);

  const activeIssuesList = useMemo<IssueItem[]>(() => {
    if (!catalog?.issues?.length || selectedDevice === "other") return ISSUES_LIST;
    const catIssues = catalog.issues.filter((i) => i.category === selectedDevice);
    if (catIssues.length === 0) return ISSUES_LIST;
    return [
      ...catIssues.map((i) => ({
        id: i.slug,
        name: i.shortName || i.name,
      })),
      { id: "other_issue", name: "Other" },
    ];
  }, [catalog, selectedDevice]);

  const filteredModels = useMemo(() => {
    if (!modelSearch) return availableModels;
    return availableModels.filter((m) =>
      m.toLowerCase().includes(modelSearch.toLowerCase())
    );
  }, [availableModels, modelSearch]);

  const toggleIssue = (issueId: string) => {
    if (selectedIssues.includes(issueId)) {
      setSelectedIssues(selectedIssues.filter((id) => id !== issueId));
    } else {
      setSelectedIssues([...selectedIssues, issueId]);
    }
  };

  const getDeviceName = (id: string) => {
    return DEVICES.find((d) => d.id === id)?.name || "Smartphone Repair";
  };

  return (
    <div className="bg-[#f7f8fa] min-h-screen py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbSchema} />
      <div className="max-w-[1240px] mx-auto">

        {/* 1. Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="mb-4 text-[12px] text-neutral-500 font-normal">
          <ol className="flex items-center gap-1.5 flex-wrap">
            <li>
              <Link href="/" className="hover:text-sfd-teal transition-colors">
                Home
              </Link>
            </li>
            <li>&gt;</li>
            <li className="text-neutral-700 font-medium" aria-current="page">
              Schedule Repair
            </li>
          </ol>
        </nav>

        {/* 2. Header & Utility Quick Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#1d1c1a] tracking-tight">
            Request a Repair
          </h1>

          <div className="flex items-center gap-3 flex-wrap text-xs font-medium text-neutral-600">
            <Link
              href="/repair-status"
              className="inline-flex items-center gap-1.5 hover:text-sfd-teal transition-colors bg-white px-3 py-1.5 rounded-lg border border-neutral-200/80 shadow-2xs"
            >
              <Activity className="w-3.5 h-3.5 text-sfd-teal" />
              <span>Track Ticket</span>
            </Link>
            <Link
              href="/faq"
              className="inline-flex items-center gap-1.5 hover:text-sfd-teal transition-colors bg-white px-3 py-1.5 rounded-lg border border-neutral-200/80 shadow-2xs"
            >
              <HelpCircle className="w-3.5 h-3.5 text-sfd-teal" />
              <span>Repair FAQ</span>
            </Link>
            <Link
              href="/review"
              className="inline-flex items-center gap-1.5 hover:text-sfd-teal transition-colors bg-white px-3 py-1.5 rounded-lg border border-neutral-200/80 shadow-2xs"
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>4.9 Reviews</span>
            </Link>
            <Link
              href="/locations/i/book-repair"
              className="inline-flex items-center gap-1.5 hover:text-sfd-teal transition-colors bg-white px-3 py-1.5 rounded-lg border border-neutral-200/80 shadow-2xs"
            >
              <MapPin className="w-3.5 h-3.5 text-sfd-teal" />
              <span>Store Branches</span>
            </Link>
          </div>
        </div>

        {/* 3. Main 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left Column: Store Details + Repair Service Summary */}
          <div className="lg:col-span-4 flex flex-col gap-4">

            {/* Store Information Card */}
            <div className="bg-white border border-neutral-200/90 rounded-[14px] p-5 shadow-xs">
              {store ? (
                <>
                  <h3 className="text-[15px] font-bold text-[#1d1c1a] mb-2.5">
                    {store.name}
                  </h3>

                  <div className="flex items-start gap-2.5 text-[12px] text-neutral-600 leading-relaxed mb-2.5">
                    <MapPin className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" />
                    <span>{store.address}</span>
                  </div>

                  <div className="flex items-center gap-2.5 text-[12px] text-neutral-700 font-medium">
                    <Phone className="w-4 h-4 text-neutral-400 shrink-0" />
                    <a href={`tel:${store.phone}`} className="hover:text-sfd-teal transition-colors">
                      {store.displayPhone}
                    </a>
                  </div>
                </>
              ) : (
                <p className="text-[12px] text-neutral-500">Loading store information…</p>
              )}
            </div>

            {/* Repair Service Summary Card */}
            <div className="bg-white border border-neutral-200/90 rounded-[14px] p-5 shadow-xs">
              <button
                type="button"
                onClick={() => setSummaryOpen(!summaryOpen)}
                className="w-full flex items-center justify-between text-left"
              >
                <h4 className="text-[14px] font-bold text-[#1d1c1a]">
                  Repair service summary
                </h4>
                {summaryOpen ? (
                  <ChevronUp className="w-4 h-4 text-neutral-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-neutral-500" />
                )}
              </button>

              {summaryOpen && (
                <div className="mt-4 pt-3 border-t border-neutral-100 space-y-3">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-neutral-500 font-normal">Device Type</span>
                    <span className="font-semibold text-neutral-900">
                      {getDeviceName(selectedDevice)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-neutral-500 font-normal">Make and Model</span>
                    <span className="font-semibold text-neutral-900">
                      {currentStep >= 2 ? `${selectedMake} ${selectedModel}` : "-"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-neutral-500 font-normal">Repair services</span>
                    <span className="font-semibold text-neutral-900">
                      {currentStep >= 3 && selectedIssues.length > 0
                        ? `${selectedIssues.length} Issue Selected ⌵`
                        : "-"}
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-400 leading-relaxed pt-2 border-t border-neutral-100">
                    The issue you select gives us a starting point. A technician will complete a full assessment of your device to verify the problem and confirm the repair work required.
                  </p>
                </div>
              )}
            </div>

          </div>

          {/* Right Column: Multi-Step Interactive Form Panels */}
          <div className="lg:col-span-8 bg-white border border-neutral-200/90 rounded-[20px] p-6 sm:p-8 shadow-xs min-h-[500px] flex flex-col justify-between">

            {/* ================= STEP 1: SELECT DEVICE ================= */}
            {currentStep === 1 && (
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-[#1d1c1a] tracking-tight mb-1">
                  Please select a device
                </h2>
                <p className="text-[13px] text-neutral-500 mb-8 font-normal">
                  You&apos;ll be guided through the device repair process shortly!
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                  {DEVICES.slice(0, 4).map((device) => (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => {
                        trackBookingStep({
                          step: 1,
                          eventName: "select_device",
                          deviceCategory: device.id,
                          deviceLabel: device.name,
                        });
                        setSelectedDevice(device.id);
                        setCurrentStep(2);
                      }}
                      className="group flex flex-col items-center justify-between p-5 rounded-[16px] border border-neutral-200 bg-white hover:border-sfd-teal hover:shadow-md transition-all duration-200 cursor-pointer h-[190px]"
                    >
                      <div className="w-24 h-24 relative flex items-center justify-center my-auto">
                        <Image
                          src={device.imageUrl}
                          alt={device.name}
                          fill
                          className="object-contain group-hover:scale-105 transition-transform duration-200"
                          sizes="96px"
                        />
                      </div>
                      <span className="text-[13.5px] font-medium text-neutral-800 group-hover:text-sfd-teal transition-colors text-center mt-2">
                        {device.name}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {DEVICES.slice(4).map((device) => (
                    <button
                      key={device.id}
                      type="button"
                      onClick={() => {
                        trackBookingStep({
                          step: 1,
                          eventName: "select_device",
                          deviceCategory: device.id,
                          deviceLabel: device.name,
                        });
                        setSelectedDevice(device.id);
                        setCurrentStep(2);
                      }}
                      className="group flex flex-col items-center justify-between p-5 rounded-[16px] border border-neutral-200 bg-white hover:border-sfd-teal hover:shadow-md transition-all duration-200 cursor-pointer h-[190px]"
                    >
                      <div className="w-24 h-24 relative flex items-center justify-center my-auto">
                        <Image
                          src={device.imageUrl}
                          alt={device.name}
                          fill
                          className="object-contain group-hover:scale-105 transition-transform duration-200"
                          sizes="96px"
                        />
                      </div>
                      <span className="text-[13.5px] font-medium text-neutral-800 group-hover:text-sfd-teal transition-colors text-center mt-2">
                        {device.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ================= STEP 2: MAKE AND MODEL (Image 1) ================= */}
            {currentStep === 2 && (
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-[#1d1c1a] tracking-tight mb-1">
                  Select your device&apos;s make and model
                </h2>
                <p className="text-[13px] text-neutral-500 mb-8 font-normal leading-relaxed">
                  Pick your device from the list below. If you&apos;re unsure of the exact model, choose the closest match. We&apos;ll confirm details when you arrive.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start mb-12">

                  {/* Make Dropdown */}
                  <div>
                    <label className="block text-[12px] text-neutral-600 mb-1.5 font-normal">
                      * Choose your make
                    </label>
                    <div className="relative">
                      <select
                        value={selectedMake}
                        onChange={(e) => {
                          setSelectedMake(e.target.value);
                          const firstModel =
                            makesAndModels[selectedDevice]?.[e.target.value]?.[0] || "";
                          setSelectedModel(firstModel);
                        }}
                        className="w-full appearance-none bg-white border border-neutral-300 rounded-full h-[46px] px-5 pr-10 text-[14px] text-neutral-800 focus:outline-none focus:border-neutral-500 shadow-xs cursor-pointer"
                      >
                        {availableMakes.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-4 h-4 text-neutral-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Model Dropdown with Search */}
                  <div>
                    <label className="block text-[12px] text-neutral-600 mb-1.5 font-normal">
                      * Model
                    </label>
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setModelDropdownOpen(!modelDropdownOpen)}
                        className="w-full flex items-center justify-between bg-white border border-neutral-300 rounded-full h-[46px] px-5 text-[14px] text-neutral-800 shadow-xs text-left"
                      >
                        <span>{selectedModel || "Select Model"}</span>
                        {modelDropdownOpen ? (
                          <ChevronUp className="w-4 h-4 text-neutral-500" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-neutral-500" />
                        )}
                      </button>

                      {/* Dropdown Menu matching Image 1 */}
                      {modelDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-neutral-200 rounded-[12px] shadow-xl z-50 overflow-hidden">
                          {/* Search bar inside dropdown */}
                          <div className="p-2.5 border-b border-neutral-100 flex items-center gap-2">
                            <Search className="w-4 h-4 text-neutral-400" />
                            <input
                              type="text"
                              value={modelSearch}
                              onChange={(e) => setModelSearch(e.target.value)}
                              placeholder="Search..."
                              className="w-full text-xs text-neutral-800 focus:outline-none placeholder-neutral-400"
                              autoFocus
                            />
                          </div>

                          {/* List of Models */}
                          <div className="max-h-[220px] overflow-y-auto py-1">
                            {filteredModels.map((m) => {
                              const isChecked = m === selectedModel;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setSelectedModel(m);
                                    setModelDropdownOpen(false);
                                    setModelSearch("");
                                  }}
                                  className={`w-full flex items-center justify-between px-4 py-2.5 text-[13px] text-left hover:bg-neutral-50 transition-colors ${
                                    isChecked
                                      ? "bg-neutral-100 font-semibold text-neutral-900"
                                      : "text-neutral-700 font-normal"
                                  }`}
                                >
                                  <span>{m}</span>
                                  {isChecked && <Check className="w-3.5 h-3.5 text-neutral-700" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Bottom Navigation Buttons: Back and Continue (CPR Style) */}
                <div className="flex items-center justify-end gap-3 pt-6 sm:pt-8 mt-8 border-t border-neutral-200/80">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="px-7 py-2.5 rounded-full border border-neutral-300 bg-white text-neutral-800 text-[13.5px] font-medium hover:bg-neutral-50 active:scale-95 transition-all cursor-pointer"
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      trackBookingStep({
                        step: 2,
                        eventName: "select_model",
                        deviceCategory: selectedDevice,
                        make: selectedMake,
                        model: selectedModel,
                      });
                      setCurrentStep(3);
                    }}
                    className="px-8 py-2.5 rounded-full bg-sfd-teal hover:bg-sfd-tealDark text-white text-[13.5px] font-medium shadow-xs hover:shadow transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <span>Continue</span>
                    <span className="text-sm font-semibold select-none leading-none">↗</span>
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 3: ISSUES SELECTION (Image 2) ================= */}
            {currentStep === 3 && (
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-[#1d1c1a] tracking-tight mb-1">
                  Please select the issues you&apos;re experiencing
                </h2>
                <p className="text-[13px] text-neutral-500 mb-8 font-normal leading-relaxed">
                  Select the issue(s) that apply to your device. If you don&apos;t see your exact problem, choose &apos;Other&apos; and describe it briefly
                </p>

                {/* Issues Grid matching Image 2 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  {activeIssuesList.map((issue) => {
                    const isChecked = selectedIssues.includes(issue.id);
                    return (
                      <div
                        key={issue.id}
                        onClick={() => toggleIssue(issue.id)}
                        className={`relative p-4 rounded-[16px] border bg-white flex flex-col items-center justify-between h-[180px] cursor-pointer transition-all duration-200 ${
                          isChecked
                            ? "border-amber-400 shadow-sm ring-1 ring-amber-400"
                            : "border-neutral-200/90 hover:border-neutral-300"
                        }`}
                      >
                        {/* Checkbox in top-right */}
                        <div className="w-full flex justify-end">
                          <div
                            className={`w-5 h-5 rounded-[4px] border flex items-center justify-center transition-colors ${
                              isChecked
                                ? "bg-amber-400 border-amber-500 text-white"
                                : "border-neutral-300 bg-white"
                            }`}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                          </div>
                        </div>

                        {/* Centered Graphic / Image */}
                        <div className="my-auto flex items-center justify-center">
                          {issue.imageUrl ? (
                            <div className="w-16 h-16 relative">
                              <Image
                                src={issue.imageUrl}
                                alt={issue.name}
                                fill
                                className="object-contain"
                                sizes="64px"
                              />
                            </div>
                          ) : (
                            <div className="w-14 h-14 bg-neutral-900 rounded-[10px] text-white flex items-center justify-center text-xl font-bold">
                              ?
                            </div>
                          )}
                        </div>

                        {/* Label */}
                        <div className="text-[12.5px] font-medium text-neutral-800 text-center leading-snug">
                          {issue.name}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Navigation Buttons: Back and Continue (CPR Style) */}
                <div className="flex items-center justify-end gap-3 pt-6 sm:pt-8 mt-8 border-t border-neutral-200/80">
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="px-7 py-2.5 rounded-full border border-neutral-300 bg-white text-neutral-800 text-[13.5px] font-medium hover:bg-neutral-50 active:scale-95 transition-all cursor-pointer"
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    disabled={selectedIssues.length === 0}
                    onClick={() => {
                      const issueLabels = selectedIssues
                        .map((id) => activeIssuesList.find((i) => i.id === id)?.name || id)
                        .join(", ");
                      trackBookingIssueSelect({
                        device: `${selectedMake} ${selectedModel}`.trim(),
                        issues: issueLabels,
                        issueCount: selectedIssues.length,
                        value: 99,
                      });
                      setCurrentStep(4);
                    }}
                    className="px-8 py-2.5 rounded-full bg-sfd-teal hover:bg-sfd-tealDark disabled:opacity-50 text-white text-[13.5px] font-medium shadow-xs hover:shadow transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                  >
                    <span>Continue</span>
                    <span className="text-sm font-semibold select-none leading-none">↗</span>
                  </button>
                </div>
              </div>
            )}

            {/* ================= STEP 4: CONTACT INFORMATION (Image 3) ================= */}
            {currentStep === 4 && (
              <div>
                <h2 className="text-[20px] sm:text-[22px] font-bold text-[#1d1c1a] tracking-tight mb-1">
                  Contact Information
                </h2>
                <p className="text-[13px] text-neutral-500 mb-8 font-normal leading-relaxed">
                  Please enter your contact information. We&apos;ll use this to follow up and help coordinate your repair.
                </p>

                <form
                  toolname="submit_repair_booking"
                  tooldescription="Submit customer contact details to confirm a same-day device repair booking at SmartFoneDoctor Philadelphia."
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!firstName || !lastName || !phone) return;

                    setIsSubmitting(true);
                    setSubmitError(null);

                    const issueLabels = selectedIssues
                      .map((id) => activeIssuesList.find((i: IssueItem) => i.id === id)?.name || id)
                      .join(", ");

                    const res = await submitLeadAction({
                      customerName: `${firstName.trim()} ${lastName.trim()}`,
                      phone: phone.trim(),
                      email: email.trim() || undefined,
                      device: `${selectedMake} ${selectedModel}`,
                      issue: issueLabels || "Hardware Diagnostic Intake",
                      storeId: storeIdParam,
                      source: "Website Booking Form",
                      estValue: 99,
                      notes: `Contact preference: ${contactPref}. Marketing opt-in: ${marketingOptIn ? "Yes" : "No"}. Device: ${selectedDevice}`,
                    });

                    setIsSubmitting(false);

                    if (res.success && res.ticketNumber) {
                      trackBookingLead({
                        eventId: res.eventId,
                        ticketNumber: res.ticketNumber,
                        device: `${selectedMake} ${selectedModel}`,
                        issue: issueLabels || "Hardware Diagnostic Intake",
                        storeId: storeIdParam,
                        value: 99,
                      });
                      setConfirmedTicket(res.ticketNumber);
                      setCurrentStep(5);
                    } else {
                      setSubmitError(res.error || "Failed to submit repair intake. Please check your phone number and try again.");
                    }
                  }}
                  className="space-y-5"
                >
                  {submitError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                      {submitError}
                    </div>
                  )}
                  {/* Name Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] text-neutral-600 mb-1.5">
                        * First name
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="John"
                        toolparamtitle="First Name"
                        toolparamdescription="Customer first name for the repair booking."
                        className="w-full h-[46px] px-4 rounded-full border border-neutral-300 text-[13.5px] text-neutral-800 focus:outline-none focus:border-neutral-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] text-neutral-600 mb-1.5">
                        * Last name
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Doe"
                        toolparamtitle="Last Name"
                        toolparamdescription="Customer last name for ticket lookup and pickup verification."
                        className="w-full h-[46px] px-4 rounded-full border border-neutral-300 text-[13.5px] text-neutral-800 focus:outline-none focus:border-neutral-500"
                      />
                    </div>
                  </div>

                  {/* Email & Phone Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12px] text-neutral-600 mb-1.5">
                        * Email address
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@example.com"
                        toolparamtitle="Email Address"
                        toolparamdescription="Customer email address for booking confirmation and repair updates."
                        className="w-full h-[46px] px-4 rounded-full border border-neutral-300 text-[13.5px] text-neutral-800 focus:outline-none focus:border-neutral-500"
                      />
                    </div>

                    <div>
                      <label className="block text-[12px] text-neutral-600 mb-1.5">
                        * Mobile number
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 123 124 423"
                        toolparamtitle="Mobile Number"
                        toolparamdescription="US mobile phone number for SMS repair status notifications."
                        className="w-full h-[46px] px-4 rounded-full border border-neutral-300 text-[13.5px] text-neutral-800 focus:outline-none focus:border-neutral-500"
                      />
                    </div>
                  </div>

                  {/* Preferred Contact Method */}
                  <div className="pt-2">
                    <label className="block text-[12.5px] font-medium text-neutral-800 mb-2">
                      How would you prefer we contact you?
                    </label>
                    <div className="flex items-center gap-6 text-[13px] text-neutral-700">
                      {(["Call", "Text", "Email"] as const).map((method) => (
                        <label key={method} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="contactPref"
                            value={method}
                            checked={contactPref === method}
                            onChange={() => setContactPref(method)}
                            toolparamtitle="Preferred Contact Method"
                            toolparamdescription="Choose whether technicians contact the customer by Call, Text, or Email."
                            className="text-sfd-teal focus:ring-sfd-teal"
                          />
                          <span>{method}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Opt-in Marketing Checkbox */}
                  <div className="pt-2 border-t border-neutral-100">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        name="marketingOptIn"
                        checked={marketingOptIn}
                        onChange={(e) => setMarketingOptIn(e.target.checked)}
                        toolparamtitle="Marketing Opt-In"
                        toolparamdescription="Optional consent to receive repair coupons and promotions via email."
                        className="mt-0.5 rounded text-sfd-teal focus:ring-sfd-teal"
                      />
                      <span className="text-[12.5px] text-neutral-800 font-medium">
                        Yes, email me coupons and special offers from SmartFoneDoctor.
                      </span>
                    </label>

                    <p className="text-[11px] text-neutral-400 leading-relaxed mt-2 pl-6">
                      By opting in, you agree to receive marketing emails from SmartFoneDoctor, including promotions, offers, and updates. You can unsubscribe at any time using the link in our emails.
                    </p>
                    <p className="text-[11px] text-neutral-400 leading-relaxed mt-1 pl-6">
                      If you select text (SMS), you agree to receive messages related to your repair request. Message frequency will vary. Message and data rates may apply. Reply STOP to opt out or HELP for help.
                    </p>
                  </div>

                  {/* Bottom Navigation Buttons: Back and Continue (CPR Style) */}
                  <div className="flex items-center justify-end gap-3 pt-6 sm:pt-8 mt-8 border-t border-neutral-200/80">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(3)}
                      className="px-7 py-2.5 rounded-full border border-neutral-300 bg-white text-neutral-800 text-[13.5px] font-medium hover:bg-neutral-50 active:scale-95 transition-all cursor-pointer"
                    >
                      Back
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-8 py-2.5 rounded-full bg-sfd-teal hover:bg-sfd-tealDark disabled:opacity-50 text-white text-[13.5px] font-medium shadow-xs hover:shadow transition-all flex items-center gap-1.5 active:scale-95 cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <span>Continue</span>
                          <span className="text-sm font-semibold select-none leading-none">↗</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ================= STEP 5: SUCCESS RECAP ================= */}
            {currentStep === 5 && (
              <div className="py-6 flex flex-col justify-between h-full">
                <div className="text-center max-w-xl mx-auto">

                  {/* Decorative Red & Teal Cross / Star Icon */}
                  <div className="flex items-center justify-center gap-1 mb-4">
                    <span className="text-sfd-teal font-black text-xl leading-none">+</span>
                    <span className="text-sfd-teal font-black text-xs leading-none">*</span>
                  </div>

                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono mb-4">
                    <span>Reference Ticket:</span>
                    <span className="text-emerald-900 font-extrabold">{confirmedTicket || "SFD-CONFIRMED"}</span>
                  </div>

                  <h2 className="text-[24px] sm:text-[28px] font-bold text-[#1d1c1a] tracking-tight mb-3">
                    Repair Request Successfully Received!
                  </h2>

                  <p className="text-[13.5px] text-neutral-600 leading-relaxed mb-6 font-normal">
                    We&apos;ve booked your bench priority queue at our <strong>{store.name}</strong> location. A technician is reviewing your device details and will prepare OEM parts for intake.
                  </p>

                  {/* Gray Customer Recap Box matching Image 4 */}
                  <div className="bg-[#f4f5f7] rounded-[14px] p-5 mb-6 text-left grid grid-cols-1 sm:grid-cols-3 gap-4 border border-neutral-200/80">
                    <div>
                      <div className="text-[11.5px] font-bold text-neutral-800 mb-1">Name</div>
                      <div className="text-[12.5px] text-neutral-600 font-medium">
                        {firstName} {lastName}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11.5px] font-bold text-neutral-800 mb-1">Device &amp; Issue</div>
                      <div className="text-[12.5px] text-neutral-600 break-words font-medium">
                        {selectedMake} {selectedModel}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11.5px] font-bold text-neutral-800 mb-1">Store Intake</div>
                      <div className="text-[12.5px] text-neutral-600 font-medium">
                        {store?.name || "Philadelphia Branch"}
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/60 text-left flex items-start gap-3 mb-6">
                    <Activity className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-blue-900 leading-relaxed">
                      <strong className="block mb-0.5">Track your diagnostic live:</strong>
                      You can check bench inspection updates anytime at our{" "}
                      <Link href={`/repair-status?ticket=${confirmedTicket || ""}`} className="font-bold underline hover:text-blue-700">
                        Repair Status Tracker
                      </Link>{" "}
                      using your ticket number.
                    </div>
                  </div>

                </div>

                {/* Bottom Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-6 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => {
                      setFirstName("");
                      setLastName("");
                      setEmail("");
                      setPhone("");
                      setConfirmedTicket(null);
                      setCurrentStep(1);
                    }}
                    className="px-6 py-2.5 rounded-full border border-neutral-300 bg-white text-neutral-700 text-[13px] font-medium hover:bg-neutral-50 transition cursor-pointer"
                  >
                    Book Another Device
                  </button>

                  <Link
                    href="/"
                    className="px-8 py-3 rounded-full bg-sfd-teal hover:bg-[#007f7b] text-white text-[13px] font-bold shadow-md transition-colors"
                  >
                    Return to Homepage
                  </Link>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}

export default ScheduleRepairWizard;
