#!/usr/bin/env node
/**
 * Bub Bots Image Build & Publish Automation
 *
 * Usage:
 *   node scripts/build-and-push-images.mjs --registry <your-registry-or-server> [--tag <tag>] [--push]
 *
 * Examples:
 *   # Build and tag locally for custom server/registry:
 *   node scripts/build-and-push-images.mjs --registry registry.my-server.com/bubbots --tag edge
 *
 *   # Build, tag, and push to your private registry:
 *   node scripts/build-and-push-images.mjs --registry registry.my-server.com/bubbots --tag edge --push
 *
 *   # Build and tag for GitHub Container Registry under your username:
 *   node scripts/build-and-push-images.mjs --registry ghcr.io/<your-username>/bubbots --tag edge --push
 */

import { spawn } from "node:child_process";
import path from "node:path";

const args = process.argv.slice(2);
function getArg(flag) {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : null;
}

const REGISTRY =
  getArg("--registry") || process.env.BUBBOTS_REGISTRY || "ghcr.io/promptagonist/bubbots-main";
const TAG = getArg("--tag") || process.env.BUBBOTS_IMAGE_TAG || "edge";
const SHOULD_PUSH = args.includes("--push");

const IMAGES = [
  {
    name: "app",
    context: ".",
    dockerfile: "infra/compose/Dockerfile",
  },
  {
    name: "computer",
    context: "infra/sandboxes/computer",
    dockerfile: "infra/sandboxes/computer/Dockerfile",
  },
  {
    name: "updater",
    context: ".",
    dockerfile: "infra/updater/Dockerfile",
  },
];

function runCommand(cmd, cmdArgs) {
  return new Promise((resolve, reject) => {
    console.log(`\n> ${cmd} ${cmdArgs.join(" ")}`);
    const proc = spawn(cmd, cmdArgs, { stdio: "inherit", shell: true });
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command exited with code ${code}`));
    });
  });
}

async function main() {
  console.log("====================================================");
  console.log("  Bub Bots Production Container Image Refactoring   ");
  console.log("====================================================");
  console.log(`Target Registry Prefix : ${REGISTRY}`);
  console.log(`Target Image Tag       : ${TAG}`);
  console.log(`Push to Registry       : ${SHOULD_PUSH ? "YES" : "NO (build & tag only)"}`);
  console.log("----------------------------------------------------\n");

  for (const img of IMAGES) {
    const fullTag = `${REGISTRY}/${img.name}:${TAG}`;
    const latestTag = `${REGISTRY}/${img.name}:latest`;

    console.log(`\n[Building ${img.name}] -> ${fullTag}`);
    await runCommand("docker", [
      "build",
      "-t",
      fullTag,
      "-t",
      latestTag,
      "-f",
      img.dockerfile,
      img.context,
    ]);

    if (SHOULD_PUSH) {
      console.log(`\n[Pushing ${img.name}] -> ${fullTag}`);
      await runCommand("docker", ["push", fullTag]);
      await runCommand("docker", ["push", latestTag]);
    }
  }

  console.log("\n====================================================");
  console.log("All Bub Bots container images processed successfully!");
  console.log("====================================================");
}

main().catch((err) => {
  console.error("Fatal error:", err.message);
  process.exit(1);
});
