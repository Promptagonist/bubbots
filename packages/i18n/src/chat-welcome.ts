import { i18n } from "@lingui/core";

export function chatWelcomeTitle(name: string): string {
  const title = i18n._({ id: "Hi! I’m {name}.", message: "Hi! I’m {name}.", values: { name } });
  // A native build with older catalogs can return the English text without interpolating it.
  return title === "Hi! I’m {name}." ? `Hi! I’m ${name}.` : title;
}

export function chatStarters() {
  return {
    plan: i18n._({
      id: "Help me turn a goal into a plan.",
      message: "Help me turn a goal into a plan.",
    }),
    research: i18n._({
      id: "Help me research a question.",
      message: "Help me research a question.",
    }),
    project: i18n._({ id: "Help me organize a project.", message: "Help me organize a project." }),
  };
}
