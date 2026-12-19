import type { ModelOAuthBegin } from "@bubbots/contracts";
import { waitForModelOAuthCompletion } from "@bubbots/core";
import { rpc } from "../api/api";

export { cancelModelOAuthAttempt, finishModelOAuthAttempt } from "@bubbots/core";

/** Polls with the caller's calls, which go to the Space that began the sign-in. */
export async function waitForModelOAuth(
  { loginId, expiresInSeconds }: Pick<ModelOAuthBegin, "loginId" | "expiresInSeconds">,
  signal?: AbortSignal,
  call = rpc,
) {
  return waitForModelOAuthCompletion(() => call("models/completeOAuth", { loginId }, { signal }), {
    expiresInSeconds,
    signal,
  });
}
