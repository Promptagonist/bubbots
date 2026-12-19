import type { RealtimeFanout, SecretStore } from "@bubbots/adapter-kit";
import { createSecretStore } from "@bubbots/adapters";
import { resolveEncryptionKey } from "@bubbots/core/node/secrets-guard";

/** Worker composition without starting job hosts or database connections. */
export async function createWorkerSecretStore(
  source: NodeJS.ProcessEnv,
  realtime?: RealtimeFanout,
): Promise<SecretStore> {
  const store = createSecretStore(resolveEncryptionKey(source), source, realtime);
  await store.start();
  return store;
}
