import type { Actor } from "@bubbots/contracts";
import { Hono } from "hono";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { VoiceDeps } from "./voice.js";
import * as voice from "./voice.js";
import { mountVoiceHttpRoutes } from "./voice-http.js";

const actor: Actor = {
  userId: "user-1",
  spaceId: "space-1",
  email: "user@example.com",
  isDeploymentOwner: false,
};

describe("mountVoiceHttpRoutes", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function setup(now: () => number = Date.now) {
    const app = new Hono();
    const deps = {} as VoiceDeps;
    mountVoiceHttpRoutes(app, deps, async () => actor, now);
    return app;
  }

  it("rejects malformed JSON and non-string fields with 400", async () => {
    const app = setup();
    const malformed = await app.request("/api/voice/speak", {
      method: "POST",
      body: "{bad json",
    });
    expect(malformed.status).toBe(400);

    const badType = await app.request("/api/voice/transcribe", {
      method: "POST",
      body: JSON.stringify({ audioBase64: 123 }),
    });
    expect(badType.status).toBe(400);

    const emptyAudio = await app.request("/api/voice/transcribe", {
      method: "POST",
      body: JSON.stringify({ audioBase64: "   " }),
    });
    expect(emptyAudio.status).toBe(400);
  });

  it("attaches a timeout-backed AbortSignal to /api/voice/transcribe", async () => {
    const spy = vi.spyOn(voice, "transcribeVoice").mockResolvedValue({ text: "hello" });
    const app = setup();

    const response = await app.request("/api/voice/transcribe", {
      method: "POST",
      body: JSON.stringify({ audioBase64: Buffer.from("audio").toString("base64") }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ text: "hello" });
    expect(spy).toHaveBeenCalledWith(
      expect.anything(),
      actor,
      expect.objectContaining({
        mimeType: "audio/webm",
        signal: expect.any(AbortSignal),
      }),
    );
  });

  it("rate-limits per user on /api/voice/speak and /api/voice/transcribe", async () => {
    vi.spyOn(voice, "synthesizeVoice").mockResolvedValue({
      bytes: new Uint8Array([1]),
      mimeType: "audio/mpeg",
    });
    const app = setup(() => 1_000);

    for (let i = 0; i < 60; i += 1) {
      const ok = await app.request("/api/voice/speak", {
        method: "POST",
        body: JSON.stringify({ text: "hi" }),
      });
      expect(ok.status).toBe(200);
    }

    const limited = await app.request("/api/voice/speak", {
      method: "POST",
      body: JSON.stringify({ text: "hi" }),
    });
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("60");
  });
});
