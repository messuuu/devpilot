"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle } from "lucide-react";

import { AppShell } from "@/components/layout/app-shell";
import { ChatComposer } from "@/components/chat/chat-composer";
import { ChatMessages } from "@/components/chat/chat-messages";
import { ChatSidebar } from "@/components/chat/chat-sidebar";
import { IndexingState } from "@/components/chat/indexing-state";
import { Button } from "@/components/ui/button";
import {
  useChatMessages,
  useChatSessions,
  useCreateChatSession,
  useSendChatMessage,
} from "@/hooks/use-chat";
import { useIndexStatus, useRepository } from "@/hooks/use-repo";

type ChatViewProps = {
  repoId: string;
};

export function ChatView({ repoId }: ChatViewProps) {
  const repoQuery = useRepository(repoId);
  const statusQuery = useIndexStatus(repoId);
  const repository = repoQuery.data;

  const indexStatus = statusQuery.data?.status ?? repository?.indexStatus;
  const isReady = indexStatus === "READY";
  const sessionsQuery = useChatSessions(repoId, isReady);
  const createSession = useCreateChatSession(repoId);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const autoCreateStarted = useRef(false);
  const sessions = sessionsQuery.data ?? [];
  const sessionId = selectedSessionId ?? sessions[0]?.id ?? null;

  const messagesQuery = useChatMessages(sessionId);
  const chat = useSendChatMessage(sessionId);

  useEffect(() => {
    autoCreateStarted.current = false;
    setSelectedSessionId(null);
  }, [repoId]);

  useEffect(() => {
    if (
      !isReady ||
      !sessionsQuery.isSuccess ||
      sessions.length > 0 ||
      createSession.isPending ||
      autoCreateStarted.current
    ) {
      return;
    }

    autoCreateStarted.current = true;
    void createSession
      .mutateAsync(`Chat with ${repository?.fullName ?? "repository"}`)
      .then((session) => setSelectedSessionId(session.id))
      .catch(() => {
        autoCreateStarted.current = false;
      });
  }, [
    createSession,
    isReady,
    repository?.fullName,
    sessions.length,
    sessionsQuery.isSuccess,
  ]);

  function handleCreateSession() {
    autoCreateStarted.current = true;
    void createSession
      .mutateAsync(`Chat with ${repository?.fullName ?? "repository"}`)
      .then((session) => setSelectedSessionId(session.id))
      .catch(() => {
        autoCreateStarted.current = false;
      });
  }

  async function handleSend(content: string) {
    try {
      await chat.sendMessage(content);
    } catch {
      // The chat hook reports the error through a toast.
    }
  }

  if (repoQuery.isLoading) {
    return (
      <AppShell title="Loading chat…">
        <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          Loading repository…
        </div>
      </AppShell>
    );
  }

  if (repoQuery.isError || !repository) {
    return (
      <AppShell title="Repository unavailable">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {repoQuery.error instanceof Error
              ? repoQuery.error.message
              : "Repository not found"}
          </p>
          <Button nativeButton={false} render={<Link href="/dashboard" />}>
            <ArrowLeft />
            Back to dashboard
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={repository.fullName}
      description={
        isReady
          ? "Ask questions grounded in this repository"
          : "Waiting for indexing to finish"
      }
      actions={
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href="/dashboard" />}
        >
          <ArrowLeft />
          Repositories
        </Button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <ChatSidebar
          repo={{
            ...repository,
            indexStatus: indexStatus ?? repository.indexStatus,
            filesProcessed:
              statusQuery.data?.filesProcessed ?? repository.filesProcessed,
            filesTotal: statusQuery.data?.filesTotal ?? repository.filesTotal,
            chunkCount: statusQuery.data?.chunkCount ?? repository.chunkCount,
            errorMessage:
              statusQuery.data?.errorMessage ?? repository.errorMessage,
          }}
          sessions={sessions}
          sessionId={sessionId}
          isLoading={sessionsQuery.isLoading}
          isError={sessionsQuery.isError}
          isCreating={createSession.isPending}
          onCreateSession={handleCreateSession}
          onSelectSession={setSelectedSessionId}
        />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {!isReady ? (
            <div className="flex flex-1 p-6">
              <IndexingState repo={repository} status={statusQuery.data} />
            </div>
          ) : (
            <>
              <ChatMessages
                messages={messagesQuery.data ?? []}
                streamText={chat.streamingText}
                isLoading={messagesQuery.isLoading}
                isError={messagesQuery.isError}
                errorMessage={
                  messagesQuery.error instanceof Error
                    ? messagesQuery.error.message
                    : undefined
                }
              />
              <ChatComposer
                disabled={!sessionId}
                streaming={chat.isStreaming}
                onSend={handleSend}
                onStop={chat.stopStreaming}
              />
            </>
          )}
        </main>
      </div>
    </AppShell>
  );
}

export default ChatView;
