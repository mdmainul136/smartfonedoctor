// Shared types and baseline data for Directory Listings & API Connectors.
// Kept free of "use client" so both Server Actions and Client Components can import safely.

export type ListingStatus = "Synced" | "Mismatch" | "Missing";
export type SyncMode =
  | "Official API"
  | "Google Auto-Sync"
  | "DataForSEO Audit"
  | "Manual Claim";

export type DirectoryTier =
  | "Tier 1 (Core Maps & Reviews)"
  | "Tier 2 (Major Citations)"
  | "Tier 3 (Local & Niche)";

export interface StoreListingEntry {
  status: ListingStatus;
  napMatch: number;
  rating: number | null;
  reviewsCount?: number;
  url: string;
  lastSynced?: string;
  issue?: string;
}

export interface DirectoryListing {
  id: string;
  name: string;
  domain: string;
  category: string;
  tier: DirectoryTier;
  authority: number; // Domain authority 1-100
  syncMode: SyncMode;
  claimPortalUrl: string;
  apiProviderId?: string;
  stores: Record<number, StoreListingEntry>;
}

export interface CatalogDirectoryItem {
  id: string;
  name: string;
  domain: string;
  category: string;
  tier: DirectoryTier;
  authority: number;
  syncMode: SyncMode;
  claimPortalUrl: string;
  description: string;
}

export interface ApiConnector {
  id: string;
  name: string;
  provider: string;
  capability:
  | "Read & Write (Bi-directional)"
  | "Read-Only (Pull Stats & NAP)"
  | "Auto-Import from Google"
  | "Automated Citation Audit";
  authType: "OAuth 2.0" | "API Key" | "Google Sync";
  connected: boolean;
  hasCredentials?: boolean;
  credentialSource?: "database" | "env" | "none";
  accountLabel: string;
  lastPulled: string;
  directoriesCovered: string[];
  locationsMatched: number;
  endpointDoc: string;
}

function createUnverifiedEntry(): StoreListingEntry {
  return {
    status: "Missing",
    napMatch: 0,
    rating: null,
    url: "",
    lastSynced: "Never",
    issue: "Not yet synced — connect API or verify manually",
  };
}

export function createUnverifiedStores(): Record<number, StoreListingEntry> {
  return {
    1: createUnverifiedEntry(),
    2: createUnverifiedEntry(),
    3: createUnverifiedEntry(),
  };
}

export const INITIAL_DIRECTORIES: DirectoryListing[] = [
  {
    id: "gmb",
    name: "Google Business Profile",
    domain: "google.com/maps",
    category: "Search & Maps",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 100,
    syncMode: "Official API",
    claimPortalUrl: "https://business.google.com",
    apiProviderId: "google-gbp",
    stores: createUnverifiedStores(),
  },
  {
    id: "yelp",
    name: "Yelp for Business",
    domain: "yelp.com",
    category: "Local Reviews",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 94,
    syncMode: "Official API",
    claimPortalUrl: "https://biz.yelp.com",
    apiProviderId: "yelp-fusion",
    stores: createUnverifiedStores(),
  },
  {
    id: "apple",
    name: "Apple Business Connect",
    domain: "maps.apple.com",
    category: "iOS Maps & Siri",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 99,
    syncMode: "Official API",
    claimPortalUrl: "https://businessconnect.apple.com",
    apiProviderId: "apple-connect",
    stores: createUnverifiedStores(),
  },
  {
    id: "bing",
    name: "Bing Places",
    domain: "bingplaces.com",
    category: "Search & Maps",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 93,
    syncMode: "Google Auto-Sync",
    claimPortalUrl: "https://www.bingplaces.com",
    apiProviderId: "bing-sync",
    stores: createUnverifiedStores(),
  },
  {
    id: "facebook",
    name: "Facebook Business Page",
    domain: "facebook.com",
    category: "Social Directory",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 96,
    syncMode: "Official API",
    claimPortalUrl: "https://business.facebook.com",
    apiProviderId: "facebook-graph",
    stores: createUnverifiedStores(),
  },
  {
    id: "trustpilot",
    name: "Trustpilot",
    domain: "trustpilot.com",
    category: "Review Platform",
    tier: "Tier 1 (Core Maps & Reviews)",
    authority: 93,
    syncMode: "Official API",
    claimPortalUrl: "https://business.trustpilot.com",
    apiProviderId: "trustpilot-api",
    stores: createUnverifiedStores(),
  },
];

export const MAINSTREAM_DIRECTORY_IDS = new Set(INITIAL_DIRECTORIES.map((d) => d.id));

export const CATALOG_DIRECTORIES: CatalogDirectoryItem[] = [];

export const INITIAL_API_CONNECTORS: ApiConnector[] = [
  {
    id: "google-gbp",
    name: "Google Business Profile API",
    provider: "Google Cloud OAuth 2.0",
    capability: "Read & Write (Bi-directional)",
    authType: "OAuth 2.0",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Google Business Profile", "Google Maps", "Google Search Local Pack"],
    locationsMatched: 0,
    endpointDoc: "mybusinessbusinessinformation.googleapis.com/v1",
  },
  {
    id: "yelp-fusion",
    name: "Yelp Fusion API",
    provider: "Yelp Developer Portal",
    capability: "Read-Only (Pull Stats & NAP)",
    authType: "API Key",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Yelp for Business"],
    locationsMatched: 0,
    endpointDoc: "api.yelp.com/v3/businesses/matches",
  },
  {
    id: "facebook-graph",
    name: "Meta / Facebook Pages Graph API",
    provider: "Meta Business Suite",
    capability: "Read & Write (Bi-directional)",
    authType: "OAuth 2.0",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Facebook Business Page", "Instagram Map Tag"],
    locationsMatched: 0,
    endpointDoc: "graph.facebook.com/v20.0/{page-id}",
  },
  {
    id: "apple-connect",
    name: "Apple Business Connect API",
    provider: "Apple Business Register",
    capability: "Read & Write (Bi-directional)",
    authType: "OAuth 2.0",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Apple Maps", "Siri Local Search", "Apple Wallet Place Card"],
    locationsMatched: 0,
    endpointDoc: "api.businessconnect.apple.com/v1/locations",
  },
  {
    id: "bing-sync",
    name: "Bing Places (Google Auto-Import)",
    provider: "Microsoft Bing Places",
    capability: "Auto-Import from Google",
    authType: "Google Sync",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Bing Places", "DuckDuckGo Maps", "Yahoo Local Feed"],
    locationsMatched: 0,
    endpointDoc: "bingplaces.com/Dashboard/GoogleImport",
  },
  {
    id: "trustpilot-api",
    name: "Trustpilot Business API",
    provider: "Trustpilot Business",
    capability: "Read-Only (Pull Stats & NAP)",
    authType: "API Key",
    connected: false,
    hasCredentials: false,
    credentialSource: "none",
    accountLabel: "Not configured",
    lastPulled: "Never",
    directoriesCovered: ["Trustpilot"],
    locationsMatched: 0,
    endpointDoc: "api.trustpilot.com/v1/business-units",
  },
];

export const MAINSTREAM_CONNECTOR_IDS = new Set(INITIAL_API_CONNECTORS.map((c) => c.id));
