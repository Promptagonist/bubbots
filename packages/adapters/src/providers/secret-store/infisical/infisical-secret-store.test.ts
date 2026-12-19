import type { AdapterContext } from "@bubbots/adapter-kit";
import { SecretNotFoundError, SecretStoreUnavailableError } from "@bubbots/adapter-kit";
import { describe, expect, it, vi } from "vitest";
import { INFISICAL_REF_PREFIX, InfisicalSecretStore } from "./infisical-secret-store.js";

const context: AdapterContext = {
  operationId: "op-1",
  traceId: "trace-1",
  userId: "user-1",
  spaceId: "space-1",
  signal: new AbortController().signal,
};

function setup() {
  let nowMs = 1_000_000;
  const stored = new Map<string, string>();
  const calls: Array<{ method: string; path: string }> = [];
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    calls.push({ method, path: url.pathname });

    if (url.pathname === "/api/v1/auth/universal-auth/login") {
      return new Response(JSON.stringify({ accessToken: "tok-1", expiresIn: 300 }), {
        status: 200,
      });
    }

    const prefix = "/api/v4/secrets/";
    if (url.pathname.startsWith(prefix)) {
      const key = url.pathname.slice(prefix.length);
      if (method === "POST") {
        const body = JSON.parse(String(init?.body)) as { secretValue: string };
        stored.set(key, body.secretValue);
        return new Response(JSON.stringify({ secret: { secretValue: body.secretValue } }), {
          status: 200,
        });
      }
      if (method === "GET") {
        const value = stored.get(key);
        if (value === undefined) {
          return new Response(JSON.stringify({ message: "Secret not found" }), { status: 404 });
        }
        return new Response(JSON.stringify({ secret: { secretValue: value } }), { status: 200 });
      }
      if (method === "DELETE") {
        if (!stored.delete(key)) {
          return new Response(JSON.stringify({ message: "Secret not found" }), { status: 404 });
        }
        return new Response(null, { status: 204 });
      }
    }

    return new Response("unexpected", { status: 500 });
  });

  const store = new InfisicalSecretStore({
    baseUrl: "https://infisical.example",
    clientId: "client-id",
    clientSecret: "client-secret",
    projectId: "proj-1",
    environment: "prod",
    folder: "/bots",
    cacheTtlMs: 10_000,
    now: () => nowMs,
    sleep: async () => {},
    fetch: fetchMock,
  });

  return {
    store,
    stored,
    calls,
    fetchMock,
    advance: (ms: number) => {
      nowMs += ms;
    },
  };
}

describe("InfisicalSecretStore", () => {
  it("authenticates on start even when sentinel lookup is 404 Secret not found", async () => {
    const { store, calls } = setup();
    await store.start();
    expect(store.describe().capabilities.degraded).toBe(false);
    expect(calls[0]).toEqual({ method: "POST", path: "/api/v1/auth/universal-auth/login" });
    await store.close();
  });

  it("puts, caches, invalidates, and deletes secrets with record-scoped refs", async () => {
    const { store, calls, advance } = setup();
    await store.start();

    const record = await store.put("super-secret", context, { recordId: "rec-1" });
    expect(store.isRemote(record.ref)).toBe(true);
    expect(record.ref.startsWith(INFISICAL_REF_PREFIX)).toBe(true);
    expect(store.redact("super-secret")).toBe("[redacted]");

    // Cache hit avoids GET
    const beforeLoadCalls = calls.length;
    expect(await store.load(record.ref, { recordId: "rec-1" })).toBe("super-secret");
    expect(calls.length).toBe(beforeLoadCalls);

    // Mismatched recordId cannot resolve the ref
    await expect(store.load(record.ref, { recordId: "rec-other" })).rejects.toBeInstanceOf(
      SecretNotFoundError,
    );

    // Expiring TTL forces a fresh GET
    advance(15_000);
    expect(await store.load(record.ref, { recordId: "rec-1" })).toBe("super-secret");
    expect(
      calls.some(
        (c) => c.method === "GET" && c.path.includes(record.ref.slice(INFISICAL_REF_PREFIX.length)),
      ),
    ).toBe(true);

    await store.delete(record.ref, { recordId: "rec-1" });
    await expect(store.load(record.ref, { recordId: "rec-1" })).rejects.toBeInstanceOf(
      SecretNotFoundError,
    );
    await store.close();
  });

  it("refuses ephemeral puts and rejects after close", async () => {
    const { store } = setup();
    await expect(store.put("temp", context, { ephemeral: true })).rejects.toThrow(
      /Ephemeral secrets require local encrypted storage/,
    );

    await store.close();
    await expect(
      store.load(
        `${INFISICAL_REF_PREFIX}bubbots_000000000000000000000000_00000000-0000-0000-0000-000000000000`,
        "rec-1",
      ),
    ).rejects.toBeInstanceOf(SecretNotFoundError);
    expect(store.describe().id).toBe("infisical");
    expect(new SecretStoreUnavailableError(503).status).toBe(503);
  });
});
