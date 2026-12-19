// Run from a clone or an extracted source archive. Only Node and Docker Compose are required.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = join(root, "infra", "compose");
const home = resolve(process.env.BUBBOTS_HOME || join(homedir(), ".bubbots"));
const file = join(home, "local.env");
const action = process.argv[2] ?? "start";
if (!["start", "stop", "status"].includes(action)) {
  throw new Error("Usage: node scripts/local.mjs [start|stop|status]");
}
const port = Number(process.env.BUBBOTS_WEB_PORT ?? 3300);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid web port");
const origin = `http://127.0.0.1:${port}`;
const env = {
  ...Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      /^(PATH|HOME|USERPROFILE|TMPDIR|TEMP|TMP|LANG|LC_ALL|XDG_RUNTIME_DIR|DOCKER_(HOST|CONFIG|CONTEXT|CERT_PATH|TLS_VERIFY)|SystemRoot|SystemDrive|APPDATA|LOCALAPPDATA|ProgramData|ProgramFiles)$/i.test(
        key,
      ),
    ),
  ),
  BUBBOTS_BUILD_CONTEXT: resolve(root),
  BUBBOTS_IMAGE: "bubbots-local/app",
  BUBBOTS_COMPUTER_IMAGE: "bubbots-local/computer",
  BUBBOTS_IMAGE_TAG: "source",
  BUBBOTS_COMPUTER_IMAGE_TAG: "source",
  BUBBOTS_WEB_BIND: "127.0.0.1",
  BUBBOTS_WEB_PORT: String(port),
  BUBBOTS_API_PORT: "0",
  WEB_ORIGIN: origin,
  BETTER_AUTH_URL: origin,
  API_URL: origin,
};
function compose(...args) {
  execFileSync(
    "docker",
    [
      "compose",
      "--project-name",
      "bubbots-local",
      "--env-file",
      file,
      "-f",
      join(dir, "docker-compose.images.yml"),
      ...args,
    ],
    { env, stdio: "inherit" },
  );
}
if (action === "start") {
  execFileSync("docker", ["info", "--format", "{{.ServerVersion}}"], { stdio: "inherit" });
  mkdirSync(home, { recursive: true, mode: 0o700 });
  const template = readFileSync(join(dir, ".env.images.example"), "utf8");
  const settings = template.replace(
    /^(POSTGRES_PASSWORD|POSTGRES_APP_PASSWORD|BETTER_AUTH_SECRET|ENCRYPTION_KEY|SCREEN_PROXY_SECRET|SANDBOX_SUPERVISOR_TOKEN)=$/gm,
    (_, key) => `${key}=${randomBytes(32).toString("hex")}`,
  );
  try {
    writeFileSync(file, settings, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  compose("-f", join(dir, "docker-compose.source.yml"), "build", "api", "computer");
  compose("pull", "--policy", "missing", "postgres", "data-init");
  compose("up", "-d", "--pull", "never", "--wait", "--wait-timeout", "300");
  console.log(`Open ${origin}`);
} else {
  compose(action === "stop" ? "stop" : "ps");
}
