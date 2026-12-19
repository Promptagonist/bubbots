// Ensures bubbots-main local runtime configs, Compose stacks, and preview configs keep their
// isolated port block (3300 web, 3301 api, 3302 www, 8380 preview, 7391 dev supervisor) and
// project identity, avoiding collisions with :3100, :3200, :4101-4105, :5170-5180, and :8080.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file) => readFileSync(path.join(root, file), "utf8");

const COLLIDING_PORT_RE =
  /(?::|\b(?:PORT|port|HOST_WEB_PORT|HOST_API_PORT)\s*[:=]\s*|-\s*["']?127\.0\.0\.1:\$\{[^}]*:-|\?\?\s*|\|\|\s*)(?:3100|3101|3200|410[1-5]|517[0-9]|5180|8080)\b/;

test("Compose local stacks isolate project name and host port defaults", () => {
  for (const file of [
    "infra/compose/docker-compose.yml",
    "infra/compose/docker-compose.images.yml",
  ]) {
    const text = read(file);
    assert.match(text, /^name: bubbots-main$/m, `${file} must set name: bubbots-main`);
    assert.match(
      text,
      /\$\{BUBBOTS_API_PORT:-\$\{BUBBOTS_MAIN_API_PORT:-3301\}\}:3100/,
      `${file} API host port must default to 3301`,
    );
    assert.match(
      text,
      /\$\{BUBBOTS_WEB_PORT:-\$\{BUBBOTS_MAIN_WEB_PORT:-3300\}\}:5173/,
      `${file} web host port must default to 3300`,
    );
  }

  // Production compose retains its production project name and Caddy proxy settings.
  const prod = read("infra/compose/docker-compose.prod.yml");
  assert.match(prod, /^name: bubbots-prod$/m);
  assert.match(prod, /BUBBOTS_HOST:\s*\$\{BUBBOTS_HOST:-/);
});

test("Local dev scripts, app configs, and .env.example stay off colliding ports", () => {
  const checks = [
    ["scripts/dev.mjs", /DEFAULT_PORTS = \{ web: 3300, api: 3301, supervisor: 7391 \}/],
    ["run-dev.bat", /HOST_WEB_PORT=3300/],
    ["apps/api/src/env.ts", /DEFAULT_WEB_PORT = 3300/],
    ["apps/api/src/env.ts", /DEFAULT_API_PORT = 3301/],
    ["apps/web/vite.config.ts", /BUBBOTS_MAIN_WEB_PORT[\s\S]*?3300/],
    ["apps/web/server/preview-middleware.ts", /BUBBOTS_MAIN_API_PORT[\s\S]*?3301/],
    ["apps/web/server/standalone-server.ts", /BUBBOTS_MAIN_WEB_PORT[\s\S]*?3300/],
    ["apps/web/src/lib/query/rpc.ts", /127\.0\.0\.1:3300\/rpc/],
    ["apps/web/playwright.config.ts", /BUBBOTS_MAIN_WEB_PORT \?\? 3300/],
    ["apps/www/www-port.mjs", /BUBBOTS_MAIN_WWW_PORT[\s\S]*?return 3302/],
    ["apps/www/scripts/capture-chat.mjs", /BUBBOTS_MAIN_WEB_PORT \?\? 3300/],
    ["apps/mobile/lib/api/server-config.ts", /LOCAL_API = "http:\/\/127\.0\.0\.1:3301"/],
    ["apps/mobile/plugins/with-app-intents.js", /http:\/\/127\.0\.0\.1:3301/],
    [".env.example", /^COMPOSE_PROJECT_NAME=bubbots-main$/m],
    [".env.example", /^BUBBOTS_MAIN_WEB_PORT=3300$/m],
    [".env.example", /^BUBBOTS_MAIN_API_PORT=3301$/m],
    ["infra/compose/.env.images.example", /^COMPOSE_PROJECT_NAME=bubbots-main$/m],
    ["infra/compose/.env.images.example", /^BUBBOTS_MAIN_WEB_PORT=3300$/m],
    ["scripts/generate-env.mjs", /BUBBOTS_MAIN_WEB_PORT=3300/],
    ["packages/testkit/src/cli/flows.ts", /http:\/\/127\.0\.0\.1:3300/],
    ["packages/testkit/src/cli/evals.ts", /http:\/\/127\.0\.0\.1:3300/],
    ["packages/testkit/src/cli/computer.ts", /http:\/\/127\.0\.0\.1:3300/],
    ["packages/testkit/src/cli/canary.ts", /http:\/\/127\.0\.0\.1:3300/],
    ["infra/preview/start.sh", /PORT=\$\{PORT:-8380\}/],
    ["infra/preview/Dockerfile", /^EXPOSE 8380$/m],
    ["infra/preview/fly.toml", /internal_port = 8380/],
    [".github/workflows/exploratory-qa.yml", /127\.0\.0\.1:8380:8380/],
  ];

  for (const [file, required] of checks) {
    const text = read(file);
    assert.match(text, required, `${file} must use isolated bubbots-main port configuration`);
    assert.ok(
      !COLLIDING_PORT_RE.test(text),
      `${file} must not reference colliding host ports (3100, 3101, 3200, 4101-4105, 5170-5180, 8080)`,
    );
  }
});
