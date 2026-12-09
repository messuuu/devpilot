"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { LoaderCircle, Send, Square } from "lucide-react";

import { Button } from "@/components/ui/button";

type ChatComposerProps = {
  disabled: boolean;
  streaming: boolean;
  onSend: (content: string) => void | Promise<void>;
  onStop: () => void;
};

export function ChatComposer({
  disabled,
  streaming,
  onSend,
  onStop,
}: ChatComposerProps) {
  const [value, setValue] = useState("");

  function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const content = value.trim();
    if (!content || disabled || streaming) return;
    setValue("");
    void onSend(content);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <div className="border-t bg-background/95 p-4 md:px-8 md:py-5">
      <form onSubmit={submit} className="mx-auto max-w-4xl">
        <div className="flex items-end gap-2 rounded-2xl border bg-card p-2 shadow-sm focus-within:ring-2 focus-within:ring-ring/30">
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled || streaming}
            rows={1}
            placeholder={disabled ? "Preparing chat…" : "Ask about architecture, files, flows…"}
            aria-label="Message DevPilot"
            className="max-h-40 min-h-10 flex-1 resize-y bg-transparent px-2 py-2 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
          />

          {streaming ? (
            <Button type="button" size="icon" variant="outline" onClick={onStop} aria-label="Stop response">
              <Square className="size-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              disabled={disabled || !value.trim()}
              aria-label="Send message"
            >
              {disabled ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
            </Button>
          )}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Press Enter to send · Shift + Enter for a new line
        </p>
      </form>
    </div>
  );
}
