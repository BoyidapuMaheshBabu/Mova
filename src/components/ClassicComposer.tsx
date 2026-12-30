import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ArrowUp, Plus, Square } from "lucide-react";
import { Button } from "@/components/ui/button";

const LINE_HEIGHT = 24;
const MAX_TEXTAREA_HEIGHT = LINE_HEIGHT * 6;

interface ClassicComposerProps {
  busy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}

export default function ClassicComposer({
  busy,
  onSend,
  onStop,
}: ClassicComposerProps) {
  const [draft, setDraft] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const trimmed = draft.trim();
  const canSend = trimmed.length > 0 && !busy;

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const nextHeight = Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT);
    textarea.style.height = `${Math.max(nextHeight, LINE_HEIGHT)}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > MAX_TEXTAREA_HEIGHT ? "auto" : "hidden";
  }, [draft]);

  const submit = () => {
    if (!canSend) return;
    onSend(trimmed);
    setDraft("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submit();
    }
  };

  const circularButtonClass =
    "size-8 rounded-full bg-mova-accent text-mova-accent-foreground hover:bg-mova-accent/90 hover:text-mova-accent-foreground dark:hover:bg-mova-accent/90 dark:hover:text-mova-accent-foreground disabled:bg-mova-accent disabled:text-mova-accent-foreground disabled:opacity-30";

  return (
    <div className="rounded-3xl border border-mova-border bg-mova-surface px-4 py-3 transition-colors focus-within:border-mova-accent focus-within:ring-2 focus-within:ring-mova-accent/20">
      <textarea
        ref={textareaRef}
        rows={1}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message MOVA…"
        aria-label="Message MOVA"
        className="block max-h-36 w-full resize-none overflow-y-hidden border-0 bg-transparent p-0 text-[15px] leading-6 text-mova-text-main outline-none placeholder:text-mova-text-subtle"
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Add attachment"
            title="Attachments are not available yet"
            className="rounded-full text-mova-text-muted hover:bg-mova-text-main/5 hover:text-mova-text-main dark:hover:bg-mova-text-main/5"
          >
            <Plus className="size-4" aria-hidden="true" />
          </Button>
          <span className="select-none px-1 text-[13px] font-medium text-mova-text-muted">
            MOVA
          </span>
        </div>

        {busy ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onStop}
            aria-label="Stop generating"
            title="Stop generating"
            className={circularButtonClass}
          >
            <Square className="size-3.5 fill-current" aria-hidden="true" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={submit}
            disabled={!canSend}
            aria-label="Send message"
            title="Send message"
            className={circularButtonClass}
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
