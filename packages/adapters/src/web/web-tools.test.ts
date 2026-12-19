import type { AdapterContext } from "@bubbots/adapter-kit";
import { describe, expect, it } from "vitest";
import { FakeWebProvider } from "../providers/web/fake/fake-web.js";
import {
  clampMaxChars,
  clampMaxResults,
  clampOffset,
  MAX_WEB_FETCH_OFFSET,
  pageWindow,
} from "./web-limits.js";
import { webFetchFromTool, webSearchFromTool } from "./web-tools.js";

const ctx: AdapterContext = {
  operationId: "1",
  traceId: "1",
  spaceId: "w",
  userId: "u",
  signal: new AbortController().signal,
};

describe("web tool apply with fake provider", () => {
  it("returns injected search and fetch results", async () => {
    const fake = new FakeWebProvider();
    fake.searchHits = [
      { title: "One", url: "https://example.test/1", snippet: "s1" },
      { title: "Two", url: "https://example.test/2", snippet: "s2" },
    ];
    fake.fetchResult = {
      url: "https://example.test/1",
      title: "One",
      text: "Body text",
      truncated: false,
    };

    await expect(webSearchFromTool(fake, ctx, { query: "q", maxResults: 1 })).resolves.toEqual({
      results: [{ title: "One", url: "https://example.test/1", snippet: "s1" }],
    });
    expect(fake.lastSearch?.query).toBe("q");

    await expect(
      webFetchFromTool(fake, ctx, { url: "https://example.test/1", maxChars: 100 }),
    ).resolves.toEqual({
      url: "https://example.test/1",
      title: "One",
      text: "Body text",
      truncated: false,
    });
  });

  it("surfaces provider errors as tool errors", async () => {
    const fake = new FakeWebProvider();
    fake.searchError = new Error("boom");
    await expect(webSearchFromTool(fake, ctx, { query: "q" })).resolves.toEqual({
      error: "boom",
    });
  });
});

describe("web tool clamps", () => {
  it("clamps maxResults and maxChars", () => {
    expect(clampMaxResults(undefined)).toBe(5);
    expect(clampMaxResults(100)).toBe(10);
    expect(clampMaxResults(0)).toBe(1);
    expect(clampMaxChars(undefined)).toBe(8_000);
    expect(clampMaxChars(10)).toBe(100);
    expect(clampMaxChars(999_999)).toBe(50_000);
  });

  it("uses the defaults when a model sends null, an empty string or a boolean", () => {
    for (const value of [null, "", "  ", true, false, {}, []]) {
      expect(clampMaxResults(value)).toBe(5);
      expect(clampMaxChars(value)).toBe(8_000);
    }
  });

  it("still reads numbers and numeric strings", () => {
    expect(clampMaxResults("3")).toBe(3);
    expect(clampMaxChars("2000")).toBe(2_000);
    expect(clampMaxResults(0)).toBe(1);
    expect(clampMaxChars("0")).toBe(100);
  });

  it("bounds offset and names the next read in a cut", () => {
    expect(clampOffset(undefined)).toBe(0);
    expect(clampOffset(-4)).toBe(0);
    expect(clampOffset(1.9)).toBe(1);
    expect(clampOffset(MAX_WEB_FETCH_OFFSET)).toBe(MAX_WEB_FETCH_OFFSET);
    expect(() => clampOffset(MAX_WEB_FETCH_OFFSET + 1)).toThrow(
      `web_fetch can skip at most ${MAX_WEB_FETCH_OFFSET} characters.`,
    );
    expect(pageWindow("cdefgh", 4, 2)).toEqual({
      text: "cdef\n\n[Content truncated; continue with offset 6]",
      truncated: true,
    });
    expect(pageWindow("ab", 4, 0)).toEqual({ text: "ab", truncated: false });
    expect(pageWindow("abcdef", 4, MAX_WEB_FETCH_OFFSET - 1)).toEqual({
      text: "abcd\n\n[Content truncated; stopped at the read limit]",
      truncated: true,
    });
  });

  it("reads the next fake window and ignores a negative offset", async () => {
    const fake = new FakeWebProvider();
    fake.fetchResult = { ...fake.fetchResult, text: "abcdefghij" };
    await expect(
      fake.fetch({ url: "https://example.test/1", maxChars: 4, offset: 2 }, ctx),
    ).resolves.toMatchObject({
      text: "cdef\n\n[Content truncated; continue with offset 6]",
      truncated: true,
    });
    await expect(
      fake.fetch({ url: "https://example.test/1", maxChars: 4, offset: -3 }, ctx),
    ).resolves.toMatchObject({
      text: "abcd\n\n[Content truncated; continue with offset 4]",
      truncated: true,
    });
    expect(fake.lastFetch?.offset).toBe(-3);

    const rejected = new FakeWebProvider();
    await expect(
      webFetchFromTool(rejected, ctx, {
        url: "https://example.test/1",
        offset: MAX_WEB_FETCH_OFFSET + 1,
      }),
    ).resolves.toEqual({
      error: `web_fetch can skip at most ${MAX_WEB_FETCH_OFFSET} characters.`,
    });
    expect(rejected.lastFetch).toBeUndefined();
  });
});
