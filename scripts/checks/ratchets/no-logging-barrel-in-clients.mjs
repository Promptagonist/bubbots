export const message =
  "Mobile and web app code may not import the @bubbots/logging root: it pulls in Node-only modules that Metro and the browser cannot bundle. Import the subpath you need, such as @bubbots/logging/best-effort or @bubbots/logging/monitoring.";

export const include = ["apps/mobile/**/*.{ts,tsx}", "apps/web/src/**/*.{ts,tsx}"];

export const pattern = /(?:from|import\s*\(?)\s*["']@bubbots\/logging["']/g;
