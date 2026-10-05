const OPENAI_DEFAULT_BASE_URL = "https://api.openai.com/v1";
const OPENAI_DEFAULT_MODEL = "gpt-5.6";

const DEFAULT_RATE_LIMIT_MAX = 12;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_REQUEST_TIMEOUT_MS = 30_000;
const DEFAULT_MAX_OUTPUT_TOKENS = 1_600;
const MAX_RATE_LIMIT_BUCKETS = 5_000;

export type AIMessage = { role: "system" | "user"; content: string };

type AIEnvironment = Record<string, string | undefined>;

export type AIProvider = { name: "openai"; apiKey: string; endpoint: string; model: string };

type RateLimitBucket = { count: number; resetAt: number };

const rateLimitBuckets = new Map<string, RateLimitBucket>();
let nextRateLimitCleanup = 0;

export const AI_GUARDRAIL = `You are NextStep AI, a British English CV expert for the UK job market.
Absolute rule: you may rewrite and improve how information is presented, but you must NEVER invent
jobs, employers, dates, qualifications, certificates, metrics or results that the user did not provide.
If information is missing, say what the user should add instead of fabricating it.
Always use British English spelling. Never use em dashes.`;

function readInteger(
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(Math.max(parsed, minimum), maximum) : fallback;
}

function trimTrailingSlashes(value: string): string {
  return value.replace(/\/+$/, "");
}

export function resolveAIProvider(environment: AIEnvironment = process.env): AIProvider {
  const openAIKey = environment["OPENAI_API_KEY"]?.trim();
  if (openAIKey) {
    const baseUrl = trimTrailingSlashes(
      environment["OPENAI_BASE_URL"]?.trim() || OPENAI_DEFAULT_BASE_URL,
    );
    return {
      name: "openai",
      apiKey: openAIKey,
      endpoint: `${baseUrl}/responses`,
      model: environment["OPENAI_MODEL"]?.trim() || OPENAI_DEFAULT_MODEL,
    };
  }

  throw new Error("AI is not configured. Add OPENAI_API_KEY to the server environment.");
}

export function buildOpenAIRequest(
  messages: AIMessage[],
  environment: AIEnvironment = process.env,
): Record<string, unknown> {
  const instructions = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content.trim())
    .filter(Boolean)
    .join("\n\n");
  const input = messages
    .filter((message) => message.role === "user")
    .map((message) => message.content.trim())
    .filter(Boolean)
    .join("\n\n");

  return {
    model: environment["OPENAI_MODEL"]?.trim() || OPENAI_DEFAULT_MODEL,
    ...(instructions ? { instructions } : {}),
    input,
    max_output_tokens: readInteger(
      environment["OPENAI_MAX_OUTPUT_TOKENS"],
      DEFAULT_MAX_OUTPUT_TOKENS,
      256,
      6_000,
    ),
  };
}

export function extractOpenAIText(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";

  const response = payload as {
    output_text?: unknown;
    output?: Array<{ content?: Array<{ type?: unknown; text?: unknown }> }>;
  };

  if (typeof response.output_text === "string" && response.output_text.trim()) {
    return response.output_text.trim();
  }

  return (response.output ?? [])
    .flatMap((item) => item.content ?? [])
    .filter((item) => item.type === "output_text" && typeof item.text === "string")
    .map((item) => String(item.text).trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

function getRateLimitConfig(environment: AIEnvironment = process.env) {
  return {
    maximum: readInteger(environment["AI_RATE_LIMIT_MAX"], DEFAULT_RATE_LIMIT_MAX, 1, 500),
    windowMs: readInteger(
      environment["AI_RATE_LIMIT_WINDOW_MS"],
      DEFAULT_RATE_LIMIT_WINDOW_MS,
      10_000,
      24 * 60 * 60 * 1000,
    ),
  };
}

export function consumeAIRateLimit(
  key: string,
  now = Date.now(),
  environment: AIEnvironment = process.env,
): { remaining: number; resetAt: number } {
  const { maximum, windowMs } = getRateLimitConfig(environment);

  if (now >= nextRateLimitCleanup || rateLimitBuckets.size > MAX_RATE_LIMIT_BUCKETS) {
    for (const [bucketKey, bucket] of rateLimitBuckets) {
      if (bucket.resetAt <= now) rateLimitBuckets.delete(bucketKey);
    }
    while (rateLimitBuckets.size > MAX_RATE_LIMIT_BUCKETS) {
      const oldestKey = rateLimitBuckets.keys().next().value as string | undefined;
      if (!oldestKey) break;
      rateLimitBuckets.delete(oldestKey);
    }
    nextRateLimitCleanup = now + windowMs;
  }

  const existing = rateLimitBuckets.get(key);
  const bucket =
    existing && existing.resetAt > now
      ? existing
      : {
          count: 0,
          resetAt: now + windowMs,
        };

  if (bucket.count >= maximum) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    throw new Error(`Too many AI requests. Please try again in ${retryAfter} seconds.`);
  }

  bucket.count += 1;
  rateLimitBuckets.set(key, bucket);
  return { remaining: maximum - bucket.count, resetAt: bucket.resetAt };
}

async function getRateLimitKey(): Promise<string> {
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const address =
      request.headers.get("cf-connecting-ip")?.trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      forwardedFor;

    if (address) return `ip:${address.slice(0, 100)}`;

    const userAgent = request.headers.get("user-agent")?.trim() || "unknown-client";
    return `client:${userAgent.slice(0, 160)}`;
  } catch {
    return "runtime:unknown";
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  environment: AIEnvironment = process.env,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutMs = readInteger(
    environment["AI_REQUEST_TIMEOUT_MS"],
    DEFAULT_REQUEST_TIMEOUT_MS,
    5_000,
    120_000,
  );
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The AI request timed out. Please try again.");
    }
    throw new Error("The AI service is temporarily unavailable. Please try again.");
  } finally {
    clearTimeout(timeout);
  }
}

function assertSuccessfulResponse(response: Response, providerName: "OpenAI") {
  if (response.status === 429) {
    throw new Error("Too many AI requests just now. Please try again shortly.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error(`${providerName} authentication failed. Check the server API key.`);
  }
  if (response.status === 402) {
    throw new Error(`${providerName} credits are exhausted.`);
  }
  if (!response.ok) {
    throw new Error(`The AI service returned an error (${response.status}). Please try again.`);
  }
}

async function chatWithOpenAI(
  provider: Extract<AIProvider, { name: "openai" }>,
  messages: AIMessage[],
  environment: AIEnvironment,
): Promise<string> {
  const response = await fetchWithTimeout(
    provider.endpoint,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${provider.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...buildOpenAIRequest(messages, environment),
        model: provider.model,
      }),
    },
    environment,
  );

  assertSuccessfulResponse(response, "OpenAI");
  const text = extractOpenAIText(await response.json());
  if (!text) throw new Error("The AI service returned an empty response. Please try again.");
  return text;
}

export async function chat(
  messages: AIMessage[],
  _options?: { temperature?: number },
): Promise<string> {
  const provider = resolveAIProvider();
  consumeAIRateLimit(await getRateLimitKey());
  return chatWithOpenAI(provider, messages, process.env);
}

export function parseJson<T>(raw: string, fallback: T): T {
  const match = raw.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (!match) return fallback;
  try {
    return JSON.parse(match[0]) as T;
  } catch {
    return fallback;
  }
}

export function toLines(raw: string): string[] {
  return raw
    .split("\n")
    .map((line) => line.replace(/^\s*[-*\u2022\d.]+\s*/, "").trim())
    .filter((line) => line.length > 3)
    .slice(0, 8);
}
