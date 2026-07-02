/**
 * GeminiService — the real AI assistant.
 *
 * Responsibilities:
 *  - Lazily construct & cache a GoogleGenAI client per API key (server default or the
 *    user's own key), so many requests reuse one initialised client.
 *  - AUTO-INITIALISE on key connect: send the hidden system prompt handshake once per key
 *    so the assistant permanently understands its role (spec requirement).
 *  - Provide three real capabilities backed by the model:
 *      * market grounding (Google Search) -> structured listings/metrics,
 *      * spec/variant discovery (Google Search),
 *      * vision image analysis.
 *
 * There are NO fake fallbacks: on failure it throws a typed error and the caller surfaces
 * a real, user-friendly message. Keys are never logged.
 */

import { GoogleGenAI } from "@google/genai";
import { createLogger } from "../infra/logger";
import { buildSystemInstruction, buildInitHandshake, type AiTask } from "./systemPrompt";
import { config } from "../config";
import { shortHash } from "../infra/crypto";

const log = createLogger("ai:gemini");

export class AiUnavailableError extends Error {
  constructor(message = "AI service is not configured. Connect a Gemini API key.") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

export class AiRequestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AiRequestError";
  }
}

interface CachedClient {
  client: GoogleGenAI;
  initialised: boolean;
}

export interface GenerateOptions {
  task: AiTask;
  isFa: boolean;
  prompt: string;
  useSearch?: boolean;
  images?: { mimeType: string; data: string }[];
  model?: string;
  expectJson?: boolean;
}

export class GeminiService {
  private clients = new Map<string, CachedClient>();

  /** Resolve the effective key: explicit per-request key wins, else server default. */
  private resolveKey(explicitKey?: string): string | null {
    const key = (explicitKey && explicitKey.trim()) || config.ai.apiKey || "";
    return key.length > 0 ? key : null;
  }

  hasKey(explicitKey?: string): boolean {
    return this.resolveKey(explicitKey) !== null;
  }

  private getClient(key: string): CachedClient {
    const id = shortHash(key);
    let cached = this.clients.get(id);
    if (!cached) {
      const client = new GoogleGenAI({
        apiKey: key,
        httpOptions: { headers: { "User-Agent": "aistudio-build" } },
      });
      cached = { client, initialised: false };
      this.clients.set(id, cached);
      log.info("Initialised Gemini client for a new key", { keyId: id });
    }
    return cached;
  }

  /**
   * Auto-initialise the assistant for a key: sends the hidden handshake exactly once so
   * the model acknowledges its permanent role. Idempotent & safe to call on every connect.
   */
  async init(explicitKey?: string, isFa = true): Promise<{ ok: boolean; message: string }> {
    const key = this.resolveKey(explicitKey);
    if (!key) throw new AiUnavailableError();
    const cached = this.getClient(key);
    if (cached.initialised) return { ok: true, message: "already-initialised" };

    try {
      const res = await cached.client.models.generateContent({
        model: config.ai.marketModel,
        contents: buildInitHandshake(isFa),
        config: { systemInstruction: buildSystemInstruction("assistant", isFa) },
      });
      cached.initialised = true;
      const message = res.text?.slice(0, 400) || (isFa ? "دستیار آماده است." : "Assistant ready.");
      log.info("Gemini assistant auto-initialised", { keyId: shortHash(key) });
      return { ok: true, message };
    } catch (err: any) {
      log.error("Gemini init failed", { err: err?.message });
      throw new AiRequestError(err?.message || "Failed to initialise AI assistant");
    }
  }

  /** Low-level generate with the permanent system instruction always attached. */
  async generate(opts: GenerateOptions, explicitKey?: string): Promise<string> {
    const key = this.resolveKey(explicitKey);
    if (!key) throw new AiUnavailableError();
    const cached = this.getClient(key);

    // Ensure the role handshake has happened at least once for this key.
    if (!cached.initialised) {
      try {
        await this.init(key, opts.isFa);
      } catch {
        // If the handshake fails we still attempt the real request; it will surface errors.
      }
    }

    const parts: any[] = [];
    if (opts.images?.length) {
      for (const img of opts.images) parts.push({ inlineData: { mimeType: img.mimeType, data: img.data } });
    }
    parts.push({ text: opts.prompt });

    const genConfig: any = { systemInstruction: buildSystemInstruction(opts.task, opts.isFa) };
    if (opts.useSearch) genConfig.tools = [{ googleSearch: {} }];
    if (opts.expectJson) genConfig.responseMimeType = "application/json";

    try {
      const res = await cached.client.models.generateContent({
        model: opts.model || config.ai.marketModel,
        contents: { parts },
        config: genConfig,
      });
      const text = res.text;
      if (!text) throw new AiRequestError("Empty response from Gemini");
      // Attach grounding sources onto a side-channel the caller can read via lastSources.
      this.lastSources = this.extractSources(res);
      return text;
    } catch (err: any) {
      log.error("Gemini generate failed", { task: opts.task, err: err?.message });
      throw new AiRequestError(err?.message || "AI request failed");
    }
  }

  lastSources: { title: string; uri: string }[] = [];

  private extractSources(res: any): { title: string; uri: string }[] {
    const chunks = res?.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (!Array.isArray(chunks)) return [];
    return chunks
      .map((c: any) => ({ title: c.web?.title || "Source", uri: c.web?.uri || "" }))
      .filter((s: any) => s.uri);
  }
}

/** Shared singleton. */
export const geminiService = new GeminiService();
