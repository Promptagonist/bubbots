import { chatStarters, chatWelcomeTitle } from "@bubbots/i18n/chat-welcome";
import bubPortrait from "@bubbots/ui-tokens/bub-portrait.webp";
import { Button } from "@bubbots/ui-web";
import { useLingui } from "@lingui/react";
import { FolderOpen, Search, Target } from "lucide-react";
import { composerDraftKey, offerComposerText } from "../../../lib/composer/composer-draft";

export function ChatWelcome({
  botId,
  name,
  showStarters,
}: {
  botId: string;
  name: string;
  showStarters: boolean;
}) {
  useLingui();
  const { plan, research, project } = chatStarters();
  const starters = [
    { icon: Target, text: plan },
    { icon: Search, text: research },
    { icon: FolderOpen, text: project },
  ];
  return (
    <div
      className={`mx-auto flex w-full max-w-[38rem] flex-col items-center gap-4 py-5 text-center ${showStarters ? "my-auto" : ""}`}
    >
      <img src={bubPortrait} alt="" width={136} height={136} className="size-24 sm:size-34" />
      <h1 className="text-display font-semibold tracking-tight" dir="auto">
        {chatWelcomeTitle(name)}
      </h1>
      {showStarters ? (
        <div className="grid w-full grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-2">
          {starters.map(({ icon: Icon, text }) => (
            <Button
              key={text}
              type="button"
              variant="outline"
              size="xl"
              className="w-full justify-start whitespace-normal text-start"
              onClick={() => offerComposerText(composerDraftKey({ botId }), text)}
            >
              <Icon aria-hidden="true" />
              <span>{text}</span>
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
