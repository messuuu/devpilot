"use client";

import { LoaderCircle, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ChatSession, Repository } from "@/lib/api";

type ChatSidebarProps = {
  repo: Repository;
  sessions: ChatSession[];
  sessionId: string | null;
  isLoading: boolean;
  isError: boolean;
  isCreating: boolean;
  onCreateSession: () => void;
  onSelectSession: (sessionId: string) => void;
};

export function ChatSidebar({
  repo,
  sessions,
  sessionId,
  isLoading,
  isError,
  isCreating,
  onCreateSession,
  onSelectSession,
}: ChatSidebarProps) {
  const statusClass =
    repo.indexStatus === "READY"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
      : repo.indexStatus === "FAILED"
        ? "border-destructive/30 bg-destructive/10 text-destructive"
        : "border-border bg-muted text-muted-foreground";

  return (
    <aside className="flex w-full shrink-0 flex-col border-b bg-card/40 md:w-72 md:border-r md:border-b-0">
      <div className="border-b p-4">
        <p className="truncate text-sm font-semibold" title={repo.fullName}>
          {repo.fullName}
        </p>
        <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
          <span className={`rounded-full border px-2 py-0.5 ${statusClass}`}>
            {repo.indexStatus === "READY"
              ? "Ready"
              : repo.indexStatus === "INDEXING"
                ? "Indexing"
                : repo.indexStatus === "FAILED"
                  ? "Failed"
                  : "Pending"}
          </span>
          <span>{repo.isPrivate ? "Private" : "Public"}</span>
        </div>

        <div className="mt-4 flex gap-2">
          <Button
            size="sm"
            className="flex-1"
            disabled={repo.indexStatus !== "READY" || isCreating}
            onClick={onCreateSession}
          >
            {isCreating ? (
              <LoaderCircle className="animate-spin" />
            ) : (
              <Plus />
            )}
            New chat
          </Button>

        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <h2 className="mb-2 px-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Sessions
        </h2>

        {isLoading && (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Loading chats…
          </p>
        )}

        {isError && (
          <p className="px-2 py-3 text-sm text-destructive" role="alert">
            Could not load chats.
          </p>
        )}

        {!isLoading && !isError && sessions.length === 0 && (
          <p className="px-2 py-3 text-sm text-muted-foreground">
            Your chats will appear here.
          </p>
        )}

        <ul className="space-y-1">
          {sessions.map((session) => (
            <li key={session.id}>
              <button
                type="button"
                aria-current={session.id === sessionId ? "page" : undefined}
                onClick={() => onSelectSession(session.id)}
                className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-muted ${
                  session.id === sessionId
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground"
                }`}
              >
                <span className="block truncate text-sm font-medium">
                  {session.title}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">
                  {new Date(session.createdAt).toLocaleString()}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
