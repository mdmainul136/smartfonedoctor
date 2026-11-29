import type { PuckPageData } from "@/puck/types";
import {
  DEFAULT_GEMINI_FLASH_MODEL,
  GEMINI_FLASH_FALLBACKS,
  discoverGeminiFlashModels,
  isGeminiModelUnavailableStatus,
  shouldFallbackGeminiModel,
} from "./geminiModels";

export type LocalAiProvider = "gemini" | "openai";

export interface LocalPuckAiOptions {
  prompt: string;
  currentData?: PuckPageData;
  mode?: "generate" | "edit";
  businessContext?: string;
  provider?: LocalAiProvider;
  model?: string;
  providerApiKey?: string;
}

export interface LocalPuckAiResult {
  data: PuckPageData;
  summary: string;
  provider: LocalAiProvider;
  model: string;
}

const DEFAULT_BUSINESS_CONTEXT = `
Business: SmartFoneDoctor (Philadelphia, PA — West Philadelphia 33 S 52nd St & University City 4016 / 4060 Lancaster Ave)
Services: Smartphone (iPhone, Samsung Galaxy, Google Pixel), Tablet (iPad), Laptop (MacBook), and Game Console (PS5, Xbox Series X, Nintendo Switch) repair & micro-soldering.
Verified Facts: 20–45 minute walk-in screen & battery service, free bench diagnostics, OEM-grade parts, zero data erasure, 90-day parts & labor warranty, Mon–Sat 10 AM – 7 PM, online booking (/schedule-repair).
Brand Design System Tokens (STRICT — match SmartFoneDoctor's actual visual identity):
- Page Canvas: #fcfcfc (warm off-white)
- Dark Surface: #1d1c1a (warm charcoal — NEVER use generic Tailwind navy #0f172a)
- Primary Accent: #00807A (SmartFone Teal)
- Card Surface: #ffffff with hairline border #e5e5e3 and ink #1d1c1a
- Hero Eyebrow Badge: badgeBg "rgba(255, 255, 255, 0.14)", badgeColor "#f5f5f4" (NEVER use glowing neon cyan #5eead4)
`.trim();

const PUCK_SCHEMA_PROMPT = `
You are a deterministic Puck page-builder JSON generator.
Output ONLY a valid JSON object with this exact top-level shape:
{
  "summary": "Short 1-sentence description of what you built or changed",
  "data": {
    "root": { "props": {} },
    "content": [ ...blocks ]
  }
}

Allowed block "type" values and their exact "props" schemas:
1. "HeroBlock":
   props: {
     "id": "HeroBlock-<unique>",
     "badgeText": string,
     "heading": string,
     "subheading": string,
     "ctaText": string,
     "ctaLink": string,
     "bgColor": hex string (default "#1d1c1a"),
     "textColor": hex string (default "#fcfcfc"),
     "accentColor": hex string (default "#00807A"),
     "badgeBg": string (default "rgba(255, 255, 255, 0.14)"),
     "badgeColor": hex string (default "#f5f5f4"),
     "padding": string (default "56px 40px"),
     "align": "left" | "center",
     "customCss": ""
   }
2. "ServicesGridBlock":
   props: {
     "id": "ServicesGridBlock-<unique>",
     "variant": "services_grid" | "benefits",
     "heading": string,
     "subheading": string,
     "displayLayout": "grid" | "flex",
     "gridColumns": number (1..6),
     "flexDirection": "row" | "column",
     "flexWrap": "wrap" | "nowrap",
     "justifyContent": "flex-start" | "center" | "space-between" | "flex-end",
     "alignItems": "stretch" | "flex-start" | "center" | "flex-end",
     "gap": string (e.g. "16px"),
     "bgColor": hex string,
     "textColor": hex string,
     "cardBgColor": hex string,
     "cardBorderColor": hex string,
     "accentColor": hex string (default "#00807A"),
     "padding": string (default "48px 32px"),
     "align": "left" | "center",
     "borderRadius": string (default "10px"),
     "customCss": "",
     "items": [
       {
         "title": string,
         "description": string,
         "badge": string,
         "price": string,
         "icon": "None"|"Shield"|"Clock"|"Zap"|"Wrench"|"Sparkles"|"Star"|"Check"|"CheckCircle2",
         "link": string,
         "linkText": string,
         "highlight": boolean,
         "colSpan": "1"|"2"|"3"|"full",
         "rowSpan": "1"|"2"
       }
     ]
   }
3. "SplitBannerBlock":
   props: {
     "id": "SplitBannerBlock-<unique>",
     "heading": string,
     "subheading": string,
     "ctaText": string,
     "ctaLink": string,
     "bgColor": hex string,
     "textColor": hex string,
     "cardBgColor": hex string,
     "cardBorderColor": hex string,
     "accentColor": hex string,
     "padding": string,
     "borderRadius": string,
     "customCss": "",
     "items": [{ "badge": string, "title": string, "description": string, "icon": "Shield"|"Clock"|"Zap"|"Wrench"|"Sparkles"|"Star"|"Check"|"CheckCircle2"|"None" }]
   }
4. "FaqBlock":
   props: {
     "id": "FaqBlock-<unique>",
     "heading": string,
     "subheading": string,
     "displayLayout": "grid" | "flex",
     "gridColumns": number (1..3),
     "gap": string (e.g. "12px"),
     "bgColor": hex string,
     "textColor": hex string,
     "cardBgColor": hex string,
     "cardBorderColor": hex string,
     "accentColor": hex string,
     "padding": string,
     "align": "left" | "center",
     "borderRadius": string,
     "customCss": "",
     "items": [{ "title": string, "description": string, "colSpan": "1"|"2"|"full" }]
   }
5. "CtaBannerBlock":
   props: {
     "id": "CtaBannerBlock-<unique>",
     "heading": string,
     "subheading": string,
     "ctaText": string,
     "ctaLink": string,
     "bgColor": hex string,
     "textColor": hex string,
     "accentColor": hex string,
     "padding": string,
     "align": "left" | "center",
     "customCss": ""
   }
6. "RichTextBlock":
   props: {
     "id": "RichTextBlock-<unique>",
     "heading": string,
     "subheading": string,
     "bodyHtml": string (valid HTML paragraph/list markup),
     "bgColor": hex string,
     "textColor": hex string,
     "padding": string,
     "align": "left" | "center",
     "customCss": ""
   }

Rules (Anti-AI-Slop & Design System):
- Always include a unique "id" inside every block's "props".
- Never invent component types outside the 6 types listed above.
- STRICT DESIGN TOKENS: Use "#1d1c1a" for dark Hero/CTA surfaces (never "#0f172a"), "#fcfcfc" for light section backgrounds, "#ffffff" for cardBgColor, "#e5e5e3" for cardBorderColor, "#1d1c1a" for dark text, and "#00807A" for accentColor.
- EDITORIAL HERO: Prefer "align": "left" on HeroBlock with a concise, factual headline (6–10 words) and neutral badge ("rgba(255, 255, 255, 0.14)" / "#f5f5f4").
- CLEAN CARD DISCIPLINE: Respect requested column counts strictly (for 3-col Services Grid or 3/6 cards, set "gridColumns": 3 and "colSpan": "1" on every card). Keep "badge" to 1–2 short words (e.g., "30-Min", "Same-Day", "Micro-Solder") — never long phrases. Use "highlight": false on cards unless emphasizing a single flagship tier.
- NO AI COPY CLICHÉS: Never write hype phrases like "#1 Express Repair Lab", "rock-solid", "seamless", "cutting-edge", "elevate", "revolutionize", "No fix, no fee!", or exclamation-mark spam. Use specific Philadelphia shop facts (33 S 52nd St, 4016 Lancaster Ave, 20–45 min bench turnaround, free diagnostics, 90-day warranty).
- Output raw JSON only, no markdown fences.
`.trim();

const ALLOWED_TYPES = new Set([
  "HeroBlock",
  "ServicesGridBlock",
  "PopularRepairsBlock",
  "SplitBannerBlock",
  "FaqBlock",
  "CtaBannerBlock",
  "RichTextBlock",
  "ContainerBlock",
  "FeatureCard",
]);

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const stripped = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    const start = stripped.indexOf("{");
    const end = stripped.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(stripped.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error("AI returned invalid JSON. Please try again or pick a different model.");
  }
}

function normalizePuckData(rawData: unknown): PuckPageData {
  const candidate = (rawData || {}) as {
    root?: { props?: Record<string, unknown> };
    content?: Array<{ type?: string; props?: Record<string, unknown> }>;
  };

  const content = Array.isArray(candidate.content)
    ? candidate.content
      .filter((b) => b && typeof b.type === "string" && ALLOWED_TYPES.has(b.type))
      .map((b, idx) => ({
        type: b.type as PuckPageData["content"][number]["type"],
        props: {
          ...(b.props || {}),
          id:
            typeof b.props?.id === "string" && b.props.id.trim()
              ? b.props.id
              : `${b.type}-ai-${Date.now()}-${idx}`,
        },
      }))
    : [];

  return {
    root: { props: candidate.root?.props || {} },
    content: content as PuckPageData["content"],
  };
}

function resolveProviderAndKey(opts: LocalPuckAiOptions): {
  provider: LocalAiProvider;
  apiKey: string;
  model: string;
} {
  const requested = opts.provider;
  const geminiKey =
    (requested === "gemini" ? opts.providerApiKey : undefined) ||
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    "";
  const openaiKey =
    (requested === "openai" ? opts.providerApiKey : undefined) ||
    process.env.OPENAI_API_KEY ||
    "";

  if (requested === "openai" && openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: opts.model || "gpt-4o-mini",
    };
  }
  if (requested === "gemini" && geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: opts.model || DEFAULT_GEMINI_FLASH_MODEL,
    };
  }
  if (geminiKey) {
    return {
      provider: "gemini",
      apiKey: geminiKey,
      model: opts.model || DEFAULT_GEMINI_FLASH_MODEL,
    };
  }
  if (openaiKey) {
    return {
      provider: "openai",
      apiKey: openaiKey,
      model: opts.model || "gpt-4o-mini",
    };
  }
  if (opts.providerApiKey?.trim()) {
    const isSk = opts.providerApiKey.trim().startsWith("sk-");
    return {
      provider: isSk ? "openai" : "gemini",
      apiKey: opts.providerApiKey.trim(),
      model: opts.model || (isSk ? "gpt-4o-mini" : DEFAULT_GEMINI_FLASH_MODEL),
    };
  }

  throw new Error(
    "No AI API key found. Set GEMINI_API_KEY or OPENAI_API_KEY in .env.local (or enter your own key in the AI panel)."
  );
}

async function requestGeminiModelJson(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs: number
): Promise<{ ok: true; text: string } | { ok: false; status: number; errText: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
          maxOutputTokens: 8192,
        },
      }),
    });
  } catch (err) {
    const isTimeout =
      err instanceof Error &&
      (err.name === "TimeoutError" ||
        err.name === "AbortError" ||
        err.message.toLowerCase().includes("timeout") ||
        err.message.toLowerCase().includes("aborted"));
    if (isTimeout) {
      return {
        ok: false,
        status: 504,
        errText: `Model ${model} timed out after ${Math.round(timeoutMs / 1000)}s.`,
      };
    }
    return {
      ok: false,
      status: 502,
      errText: err instanceof Error ? err.message : "Network error contacting Gemini API.",
    };
  }

  if (!res.ok) {
    const errText = await res.text();
    return { ok: false, status: res.status, errText };
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    return { ok: false, status: 502, errText: `Gemini (${model}) returned an empty response.` };
  }
  return { ok: true, text };
}

async function callGeminiJson(
  apiKey: string,
  requestedModel: string,
  systemPrompt: string,
  userPrompt: string
): Promise<{ text: string; model: string }> {
  const queue = Array.from(new Set([requestedModel, ...GEMINI_FLASH_FALLBACKS]));
  const tried = new Set<string>();
  let lastError = "Gemini API request failed.";
  let hadUnavailableModel = false;
  const maxAttempts = 4;
  let attempts = 0;

  for (let i = 0; i < queue.length && attempts < maxAttempts; i++) {
    const candidate = queue[i];
    if (tried.has(candidate)) continue;
    tried.add(candidate);
    attempts++;

    // Give primary model generous 55s window, fallbacks 40s so total stays well within server limits.
    const timeoutMs = attempts === 1 ? 55000 : 40000;
    const attempt = await requestGeminiModelJson(
      apiKey,
      candidate,
      systemPrompt,
      userPrompt,
      timeoutMs
    );
    if (attempt.ok) {
      return { text: attempt.text, model: candidate };
    }

    lastError = `Gemini API error (${attempt.status}): ${attempt.errText.slice(0, 240)}`;
    if (!shouldFallbackGeminiModel(attempt.status, attempt.errText)) {
      throw new Error(lastError);
    }

    const isUnavailable = isGeminiModelUnavailableStatus(attempt.status, attempt.errText);
    if (isUnavailable) {
      hadUnavailableModel = true;
      // Only query ListModels when a static model ID was actually unavailable/404
      if (i === queue.length - 1) {
        const discovered = await discoverGeminiFlashModels(apiKey);
        for (const m of discovered) {
          if (!tried.has(m)) queue.push(m);
        }
      }
    }
  }

  throw new Error(
    hadUnavailableModel ? lastError : lastError || "No compatible Gemini Flash model was available for this key."
  );
}

async function callOpenAiJson(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(55000),
    body: JSON.stringify({
      model,
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content;
  if (!text) throw new Error("OpenAI returned an empty response.");
  return text;
}

/**
 * Self-hosted Puck AI wrapper (no Puck Cloud / no paid Puck plan required).
 * Routes directly to Gemini or OpenAI using your own API key.
 */
export async function localPuckHandler(
  opts: LocalPuckAiOptions
): Promise<LocalPuckAiResult> {
  if (!opts.prompt || !opts.prompt.trim()) {
    throw new Error("Prompt is required.");
  }

  const { provider, apiKey, model } = resolveProviderAndKey(opts);
  const systemPrompt = `${PUCK_SCHEMA_PROMPT}\n\nBusiness Context:\n${opts.businessContext || DEFAULT_BUSINESS_CONTEXT
    }`;

  const hasExistingBlocks =
    Array.isArray(opts.currentData?.content) && opts.currentData.content.length > 0;
  const userPrompt =
    opts.mode === "edit" && hasExistingBlocks
      ? `Task: Modify or extend the existing Puck page JSON below according to the user's request. Preserve existing blocks unless asked to change them.\n\nCurrent Puck JSON:\n${JSON.stringify(
        opts.currentData
      )}\n\nUser Request:\n${opts.prompt}`
      : `Task: Generate a complete, conversion-focused Puck page JSON for the user's request.\n\nUser Request:\n${opts.prompt}`;

  let rawText: string;
  let resolvedModel = model;
  if (provider === "openai") {
    rawText = await callOpenAiJson(apiKey, model, systemPrompt, userPrompt);
  } else {
    const geminiResult = await callGeminiJson(apiKey, model, systemPrompt, userPrompt);
    rawText = geminiResult.text;
    resolvedModel = geminiResult.model;
  }

  const parsed = extractJsonObject(rawText);
  const normalized = normalizePuckData(parsed.data ?? parsed);

  if (normalized.content.length === 0) {
    throw new Error("AI returned 0 valid Puck blocks. Please refine your prompt.");
  }

  return {
    data: normalized,
    summary:
      typeof parsed.summary === "string"
        ? parsed.summary
        : `Generated ${normalized.content.length} Puck blocks.`,
    provider,
    model: resolvedModel,
  };
}

