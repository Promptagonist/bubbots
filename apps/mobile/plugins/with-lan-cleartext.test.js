import { expect, it } from "vitest";
import { enableLanCleartext } from "./with-lan-cleartext.js";

it("sets android:usesCleartextTraffic=true so self-hosted LAN IP connections work in release builds", () => {
  const manifest = { application: [{ $: { "android:name": ".MainApplication" } }] };
  expect(enableLanCleartext(manifest).application[0].$).toEqual({
    "android:name": ".MainApplication",
    "android:usesCleartextTraffic": "true",
  });
});

it("handles a manifest missing an application node without throwing", () => {
  expect(enableLanCleartext({})).toEqual({});
});
