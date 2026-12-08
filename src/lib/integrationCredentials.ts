/**
 * One place that decides which credential each integration uses.
 *
 * Server-only (reads process.env). Every screen that shows whether an API is
 * connected, and every action that calls one, goes through these helpers, so
 * "API sync" never says "Not configured" while another page quietly uses a key
 * (or the other way round).
 *
 * Order everywhere: a credential saved in the admin (database) wins over an
 * environment variable.
 */

export type CredentialSource = "database" | "env" | "none";

export function cleanSecret(val: string | null | undefined): string | undefined {
  const s = val?.trim();
  if (!s || s.includes("••")) return undefined;
  return s;
}

/** Google OAuth access ("ya29.") and refresh ("1//") tokens are not API keys. */
export function isGoogleOAuthToken(val: string | undefined): boolean {
  return Boolean(val && (val.startsWith("ya29.") || val.startsWith("1//")));
}

export function resolveConnectorCredentials(c: {
  id: string;
  apiKeyEncrypted?: string | null;
  apiSecretEncrypted?: string | null;
}): {
  hasCredentials: boolean;
  source: CredentialSource;
  primaryKey?: string;
  secondarySecret?: string;
  /** Google only: a real Maps/Places API key (never an OAuth token). */
  googleApiKey?: string;
  /** Google only: OAuth is available (saved token/secret or env tokens). */
  hasGoogleOAuth?: boolean;
} {
  const dbKey = cleanSecret(c.apiKeyEncrypted);
  const dbSecret = cleanSecret(c.apiSecretEncrypted);

  if (c.id === "google-gbp") {
    const envMapsKey = cleanSecret(
      process.env.GOOGLE_MAPS_API_KEY || process.env.GOOGLE_PLACES_API_KEY
    );
    const envAccess = cleanSecret(process.env.GOOGLE_GBP_ACCESS_TOKEN);
    const envRefresh = cleanSecret(process.env.GOOGLE_GBP_REFRESH_TOKEN);
    const googleApiKey = (dbKey && !isGoogleOAuthToken(dbKey) ? dbKey : undefined) || envMapsKey;
    const hasGoogleOAuth =
      isGoogleOAuthToken(dbKey) || Boolean(dbSecret) || Boolean(envAccess || envRefresh);

    if (dbKey || dbSecret) {
      return {
        hasCredentials: true,
        source: "database",
        primaryKey: dbKey || envMapsKey,
        secondarySecret: dbSecret || envRefresh,
        googleApiKey,
        hasGoogleOAuth,
      };
    }
    if (envMapsKey || hasGoogleOAuth) {
      return {
        hasCredentials: true,
        source: "env",
        primaryKey: envMapsKey || envAccess || envRefresh,
        secondarySecret: envRefresh,
        googleApiKey: envMapsKey,
        hasGoogleOAuth,
      };
    }
    return { hasCredentials: false, source: "none", hasGoogleOAuth: false };
  }

  let envKey: string | undefined;
  if (c.id === "yelp-fusion") envKey = cleanSecret(process.env.YELP_API_KEY);
  else if (c.id === "facebook-graph") {
    envKey = cleanSecret(process.env.META_ACCESS_TOKEN || process.env.FACEBOOK_ACCESS_TOKEN);
  } else if (c.id === "trustpilot-api") {
    envKey = cleanSecret(process.env.TRUSTPILOT_API_KEY);
  } else if (c.id === "dataforseo-scanner") {
    const login = cleanSecret(process.env.DATAFORSEO_LOGIN);
    const pass = cleanSecret(process.env.DATAFORSEO_PASSWORD);
    envKey = login && pass ? `${login}:${pass}` : cleanSecret(process.env.DATAFORSEO_API_KEY);
  } else if (c.id === "apple-connect") {
    envKey = cleanSecret(process.env.APPLE_BUSINESS_CONNECT_TOKEN);
  } else if (c.id === "bing-sync") {
    envKey = cleanSecret(process.env.BING_PLACES_API_KEY);
  }

  if (dbKey) {
    return { hasCredentials: true, source: "database", primaryKey: dbKey, secondarySecret: dbSecret };
  }
  if (envKey) {
    return { hasCredentials: true, source: "env", primaryKey: envKey };
  }
  return { hasCredentials: false, source: "none" };
}

type ConnectorRow = { apiKeyEncrypted?: string | null; apiSecretEncrypted?: string | null } | null | undefined;

/** Google Maps/Places API key for ratings & review lookups (never an OAuth token). */
export function getGooglePlacesKey(conn: ConnectorRow): string | undefined {
  return resolveConnectorCredentials({ id: "google-gbp", ...(conn ?? {}) }).googleApiKey;
}

/** Whether Google Business Profile OAuth is available (saved or via env). */
export function hasGoogleBusinessOAuth(conn: ConnectorRow): boolean {
  return Boolean(resolveConnectorCredentials({ id: "google-gbp", ...(conn ?? {}) }).hasGoogleOAuth);
}

export function getYelpApiKey(conn: ConnectorRow): string | undefined {
  return resolveConnectorCredentials({ id: "yelp-fusion", ...(conn ?? {}) }).primaryKey;
}

/**
 * Gemini / OpenAI keys. Admin Settings first, then env. GOOGLE_AI_API_KEY is
 * accepted as a Gemini key everywhere (it already was in the content tools).
 */
export function resolveAiKeys(settings?: {
  geminiApiKey?: string | null;
  openaiApiKey?: string | null;
} | null): { gemini?: string; openai?: string } {
  return {
    gemini:
      cleanSecret(settings?.geminiApiKey) ||
      cleanSecret(process.env.GEMINI_API_KEY) ||
      cleanSecret(process.env.GOOGLE_AI_API_KEY),
    openai: cleanSecret(settings?.openaiApiKey) || cleanSecret(process.env.OPENAI_API_KEY),
  };
}
