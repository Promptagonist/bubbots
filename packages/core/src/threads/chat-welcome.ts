import type { Bot, ThreadSnapshot } from "@bubbots/contracts";
import { FIRST_BOT_SPAWN_KEY } from "@bubbots/contracts";

/** Show the welcome only at the beginning of the onboarding bot's conversation. */
export function chatWelcomeState(
  bot: (Pick<Bot, "id"> & Partial<Pick<Bot, "spawnKey">>) | undefined,
  thread:
    | (Pick<ThreadSnapshot, "botId" | "olderCursor"> & {
        messages: readonly { role: string }[];
      })
    | null,
): "empty" | "intro" | undefined {
  if (
    bot?.spawnKey !== FIRST_BOT_SPAWN_KEY ||
    thread?.botId !== bot.id ||
    thread.olderCursor !== null ||
    thread.messages.some((message) => message.role === "user")
  ) {
    return undefined;
  }
  return thread.messages.length ? "intro" : "empty";
}
