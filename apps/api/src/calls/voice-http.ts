import { MAX_TRANSCRIBE_BYTES } from "@bubbots/adapters";
import type { Actor } from "@bubbots/contracts";
import { SettingsScopeSchema } from "@bubbots/contracts";
import { deadlineSignal } from "@bubbots/core";
import { runAsTenant } from "@bubbots/db";
import { ORPCError } from "@orpc/server";
import type { Context, Hono } from "hono";
import { z } from "zod";
import { readBoundedBody } from "../http/http-body.js";
import { windowCounter } from "../http/window-counter.js";
import { voiceHttpError } from "../voice/http-errors.js";
import type { VoiceDeps } from "./voice.js";
import { synthesizeVoice, transcribeVoice } from "./voice.js";

const VOICE_TIMEOUT_MS = 60_000;
const VOICE_RATE_WINDOW_MS = 60_000;
const VOICE_REQUESTS_PER_WINDOW = 60;
export const MAX_SPEAK_REQUEST_BYTES = 16 * 1024;
export const MAX_TRANSCRIBE_REQUEST_BYTES = 4 * Math.ceil(MAX_TRANSCRIBE_BYTES / 3) + 1024;

const optionalTrimmedString = (max?: number) =>
  z
    .string()
    .transform((value) => value.trim())
    .transform((value) => (value ? (max ? value.slice(0, max) : value) : undefined))
    .optional();

const SpeakBodySchema = z.object({
  text: z.string().optional().default(""),
  callId: optionalTrimmedString(200),
  voiceId: optionalTrimmedString(),
  botId: optionalTrimmedString(),
  scope: SettingsScopeSchema.optional(),
});

const TranscribeBodySchema = z.object({
  audioBase64: z.string().trim().min(1, "Recording is empty."),
  mimeType: z
    .string()
    .transform((value) => value.trim() || "audio/webm")
    .optional()
    .default("audio/webm"),
  language: optionalTrimmedString(),
  callId: optionalTrimmedString(200),
});

export function mountVoiceHttpRoutes(
  app: Hono,
  deps: VoiceDeps,
  authenticate: (c: Context) => Promise<Actor | null>,
  now: () => number = Date.now,
) {
  const requests = windowCounter(VOICE_RATE_WINDOW_MS, now);

  app.post("/api/voice/speak", async (c) => {
    const actor = await authenticate(c);
    if (!actor) return c.json({ error: "Unauthorized" }, 401);
    if (requests(`user:${actor.userId}`) > VOICE_REQUESTS_PER_WINDOW) {
      return c.json({ error: "Too many voice requests. Try again shortly." }, 429, {
        "retry-after": String(VOICE_RATE_WINDOW_MS / 1000),
      });
    }
    const raw = await readBoundedBody(c.req.raw, MAX_SPEAK_REQUEST_BYTES);
    if (raw === null) return c.json({ error: "Request body is too large." }, 413);
    const parsed = parseVoiceBody(raw, SpeakBodySchema);
    if (!parsed.ok) return c.json({ error: parsed.message }, 400);
    try {
      const clip = await runAsTenant(actor, () =>
        synthesizeVoice(deps, actor, {
          text: parsed.data.text,
          callId: parsed.data.callId,
          voiceId: parsed.data.voiceId,
          botId: parsed.data.botId,
          scope: parsed.data.scope,
          signal: deadlineSignal(VOICE_TIMEOUT_MS, c.req.raw.signal),
        }),
      );
      // Copy into a fresh ArrayBuffer-backed view: DOM-lib BodyInit rejects
      // Uint8Array<ArrayBufferLike> since TS 5.7.
      return new Response(new Uint8Array(clip.bytes), {
        headers: {
          "content-type": clip.mimeType,
          "cache-control": "no-store",
          // Set only when the provider spoke with a voice other than the one asked for.
          ...(clip.voiceId ? { "x-voice-id": clip.voiceId } : {}),
        },
      });
    } catch (error) {
      return voiceHttpError(c, error);
    }
  });

  app.post("/api/voice/transcribe", async (c) => {
    const actor = await authenticate(c);
    if (!actor) return c.json({ error: "Unauthorized" }, 401);
    if (requests(`user:${actor.userId}`) > VOICE_REQUESTS_PER_WINDOW) {
      return c.json({ error: "Too many voice requests. Try again shortly." }, 429, {
        "retry-after": String(VOICE_RATE_WINDOW_MS / 1000),
      });
    }
    const raw = await readBoundedBody(c.req.raw, MAX_TRANSCRIBE_REQUEST_BYTES);
    if (raw === null) return c.json({ error: "Request body is too large." }, 413);
    const parsed = parseVoiceBody(raw, TranscribeBodySchema);
    if (!parsed.ok) return c.json({ error: parsed.message }, 400);
    try {
      const audio = decodeAudioBase64(parsed.data.audioBase64);
      const result = await runAsTenant(actor, () =>
        transcribeVoice(deps, actor, {
          audio,
          mimeType: parsed.data.mimeType,
          language: parsed.data.language,
          callId: parsed.data.callId,
          signal: deadlineSignal(VOICE_TIMEOUT_MS, c.req.raw.signal),
        }),
      );
      return c.json({ text: result.text });
    } catch (error) {
      return voiceHttpError(c, error);
    }
  });
}

function parseVoiceBody<T>(
  raw: string,
  schema: z.ZodType<T>,
): { ok: true; data: T } | { ok: false; message: string } {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, message: "Invalid JSON request body." };
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    return { ok: false, message: result.error.issues[0]?.message ?? "Invalid request body." };
  }
  return { ok: true, data: result.data };
}

function decodeAudioBase64(value: string): Uint8Array {
  const bytes = new Uint8Array(Buffer.from(value, "base64"));
  if (bytes.byteLength === 0) {
    throw new ORPCError("BAD_REQUEST", { message: "Recording is empty." });
  }
  return bytes;
}
