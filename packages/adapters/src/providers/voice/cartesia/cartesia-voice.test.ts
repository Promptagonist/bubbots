import type { AdapterContext } from "@bubbots/adapter-kit";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CartesiaVoiceProvider, cartesiaVoice } from "./cartesia-voice.js";

const context: AdapterContext = {
  operationId: "op-1",
  traceId: "trace-1",
  userId: "user-1",
  spaceId: "space-1",
  signal: new AbortController().signal,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("CartesiaVoiceProvider", () => {
  it("describes its catalog and synthesis capabilities", () => {
    const provider = cartesiaVoice.create({});
    expect(provider).toBeInstanceOf(CartesiaVoiceProvider);
    expect(provider.describe()).toEqual({
      id: "cartesia",
      contractVersion: "1",
      adapterVersion: "0.1.0",
      capabilities: { catalog: true, synthesize: true, transcribe: false },
    });
    expect(cartesiaVoice.catalog.transcribe).toBe(false);
  });

  it("verifies API keys via GET /voices?limit=1 with required headers", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await new CartesiaVoiceProvider().verify("sk_test", context);

    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.cartesia.ai/voices?limit=1",
      expect.objectContaining({
        headers: {
          Authorization: "Bearer sk_test",
          "Cartesia-Version": "2026-08-14",
        },
      }),
    );
  });

  it("walks cursor pages for listVoices using next_page and last-id fallback", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ id: "v1", name: "Alpha", description: "Calm" }],
            has_more: true,
            next_page: "cursor-2",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            voices: [{ voice_id: "v2", name: "Beta" }],
            has_more: true,
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ id: "v3", name: "Gamma" }, { name: "missing-id" }]), {
          status: 200,
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const voices = await new CartesiaVoiceProvider().listVoices("sk_test", context);

    expect(voices).toEqual([
      { id: "v1", label: "Alpha", description: "Calm" },
      { id: "v2", label: "Beta", description: undefined },
      { id: "v3", label: "Gamma", description: undefined },
    ]);
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual([
      "https://api.cartesia.ai/voices?limit=100",
      "https://api.cartesia.ai/voices?limit=100&starting_after=cursor-2",
      "https://api.cartesia.ai/voices?limit=100&starting_after=v2",
    ]);
  });

  it("synthesizes mp3 audio with bit_rate output_format and surfaces HTTP errors", async () => {
    const bytes = Uint8Array.from([1, 2, 3, 4]);
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(bytes, { status: 200, headers: { "content-type": "audio/mpeg" } }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "bad request" }), { status: 400 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const provider = new CartesiaVoiceProvider();
    const clip = await provider.synthesize(
      { apiKey: "sk_test", text: "Hello", voiceId: "v1" },
      context,
    );

    expect(clip.mimeType).toBe("audio/mpeg");
    expect(Array.from(clip.bytes)).toEqual([1, 2, 3, 4]);
    const init = fetchMock.mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toEqual({
      model_id: "sonic-3",
      transcript: "Hello",
      voice: { id: "v1" },
      output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 },
    });

    await expect(
      provider.synthesize({ apiKey: "sk_test", text: "Hello", voiceId: "v1" }, context),
    ).rejects.toThrow(/speaking failed: bad request/);
  });
});
