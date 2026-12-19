// Build a Windows installer with the exact committed sources for This computer.
// Never package a developer's checkout, local configuration or dependency folders.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import builder from "electron-builder";

const desktop = fileURLToPath(new URL("../", import.meta.url));
const root = resolve(desktop, "../..");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
if (git("status", "--porcelain", "--untracked-files=normal"))
  throw new Error("Package from a clean Git checkout.");
const revision = git("rev-parse", "HEAD");
const staging = mkdtempSync(join(tmpdir(), "bubbots-source-"));
try {
  const source = join(staging, "source");
  const archive = join(staging, "source.tar");
  mkdirSync(source);
  git(
    "archive",
    "--format=tar",
    "-o",
    archive,
    revision,
    "--",
    ".dockerignore",
    ".pnpmfile.cjs",
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "turbo.json",
    "lingui.config.ts",
    "tsconfig*.json",
    "patches",
    "packages",
    "scripts",
    "apps/api",
    "apps/worker",
    "apps/web",
    "apps/desktop/package.json",
    "apps/mobile/package.json",
    "apps/www/package.json",
    "infra/compose",
    "infra/sandboxes",
    "infra/updater",
    "LICENSE",
    "NOTICE",
  );
  execFileSync("tar", ["-xf", archive, "-C", source]);
  const marker = join(staging, "source-revision");
  writeFileSync(marker, revision);
  const { build } = JSON.parse(readFileSync(join(desktop, "package.json"), "utf8"));
  await builder.build({
    projectDir: desktop,
    targets: builder.Platform.WINDOWS.createTarget("nsis", builder.Arch.x64),
    publish: "never",
    config: {
      extraResources: [
        ...build.extraResources,
        { from: source, to: "stack/source" },
        { from: marker, to: "stack/source-revision" },
      ],
    },
  });
} finally {
  rmSync(staging, { recursive: true, force: true });
}
