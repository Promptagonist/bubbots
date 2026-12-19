import crypto from "node:crypto";
import fs from "node:fs/promises";

const pgPass = crypto.randomBytes(24).toString("hex");
const pgAppPass = crypto.randomBytes(24).toString("hex");
const authSecret = crypto.randomBytes(32).toString("hex");
const encKey = crypto.randomBytes(32).toString("hex");
const screenSecret = crypto.randomBytes(24).toString("hex");
const supervisorToken = crypto.randomBytes(24).toString("hex");

const envContent = `# Bub Bots Docker Desktop Local Environment
NODE_ENV=production
POSTGRES_USER=bubbots
POSTGRES_PASSWORD=${pgPass}
POSTGRES_DB=bubbots
POSTGRES_APP_PASSWORD=${pgAppPass}

BETTER_AUTH_SECRET=${authSecret}
ENCRYPTION_KEY=${encKey}
SCREEN_PROXY_SECRET=${screenSecret}
SANDBOX_SUPERVISOR_TOKEN=${supervisorToken}

# Isolated port & Compose project allocation for bubbots-main (avoids 3100, 3200, 4101-4105, 5170-5180, 8080)
COMPOSE_PROJECT_NAME=bubbots-main
BUBBOTS_MAIN_WEB_PORT=3300
BUBBOTS_MAIN_API_PORT=3301
BUBBOTS_MAIN_WWW_PORT=3302
BUBBOTS_WEB_PORT=3300
BUBBOTS_API_PORT=3301
WEB_PORT=3300
API_PORT=3301
WWW_PORT=3302
BUBBOTS_WEB_BIND=127.0.0.1
BUBBOTS_HOST=localhost

BETTER_AUTH_URL=http://127.0.0.1:3300
WEB_ORIGIN=http://127.0.0.1:3300
API_URL=http://127.0.0.1:3301
API_PROXY_TARGET=http://127.0.0.1:3301

CONTENT_ENCRYPTION=on
SECRET_STORE=encrypted
SIGNUPS_ENABLED=true
`;

await fs.writeFile(".env", envContent, "utf8");
console.log(
  "Fresh .env generated successfully for bubbots-main on ports 3300 (web) and 3301 (api).",
);
