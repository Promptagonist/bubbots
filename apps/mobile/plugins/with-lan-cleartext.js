// Lets release builds reach a self-hosted server over http:// on the LAN.
// JS (lib/api/endpoint.ts) already refuses http:// for public hosts.
const { withAndroidManifest } = require("expo/config-plugins");

function enableLanCleartext(manifest) {
  const app = manifest.application?.[0];
  if (app) app.$["android:usesCleartextTraffic"] = "true";
  return manifest;
}

function withLanCleartext(config) {
  return withAndroidManifest(config, (cfg) => {
    enableLanCleartext(cfg.modResults.manifest);
    return cfg;
  });
}

module.exports = withLanCleartext;
module.exports.enableLanCleartext = enableLanCleartext;
