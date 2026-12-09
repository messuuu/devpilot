"use client";

import { useEffect, useRef } from "react";
import { Bot, LoaderCircle, UserRound } from "lucide-react";

import { ChatMarkdown } from "@/components/chat/chat-markdown";
import { CitationChips } from "@/components/chat/citation-chips";
import type { ChatMessage } from "@/lib/api";

type ChatMessagesProps = {
  messages: ChatMessage[];
  streamText: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage?: string;
};

export function ChatMessages({
  messages,
  streamText,
  isLoading,
  isError,
  errorMessage,
}: ChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streamText]);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" />
        Loading messages…
      </div>
    );
  }

  return (
    <section
      aria-label="Chat messages"
      className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {isError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
            {errorMessage || "Could not load chat messages."}
          </p>
        )}

        {messages.length === 0 && !streamText && !isError && (
          <div className="my-auto flex min-h-64 flex-col items-center justify-center text-center">
            <div className="mb-4 rounded-2xl border bg-card p-3 text-primary">
              <Bot className="size-6" />
            </div>
            <h2 className="font-heading text-xl font-semibold">
              Ask about {"this repository"}
            </h2>
            <p className="mt-2 max-w-md text-sm text-muted-foreground">
              Ask a question about the indexed code. DevPilot will search the
              repository and include relevant source citations.
            </p>
          </div>
        )}

        {messages.map((message) => {
          const isUser = message.role === "USER";

          return (
            <article
              key={message.id}
              className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
            >
              {!isUser && (
                <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border bg-card text-primary">
                  <Bot className="size-4" />
                </div>
              )}

              <div
                className={`min-w-0 max-w-[min(88%,48rem)] rounded-2xl border px-4 py-3 ${
                  isUser
                    ? "border-primary/20 bg-primary text-primary-foreground"
                    : "bg-card"
                }`}
              >
                <ChatMarkdown content={message.content} />
                {!isUser && message.citations.length > 0 && (
                  <CitationChips citations={message.citations} />
                )}
              </div>

              {isUser && (
                <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border bg-muted">
                  <UserRound className="size-4" />
                </div>
              )}
            </article>
          );
        })}

        {streamText && (
          <article className="flex justify-start gap-3">
            <div className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full border bg-card text-primary">
              <Bot className="size-4" />
            </div>
            <div className="min-w-0 max-w-[min(88%,48rem)] rounded-2xl border bg-card px-4 py-3">
              <ChatMarkdown content={streamText} />
              <span className="mt-2 inline-block size-1.5 animate-pulse rounded-full bg-primary" />
            </div>
          </article>
        )}

        <div ref={bottomRef} />
      </div>
    </section>
  );
}
