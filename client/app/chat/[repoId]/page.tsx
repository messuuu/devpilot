"use client";

import { Suspense, use } from "react";

import  ChatView  from "@/components/chat/chat-view";
import { RequireAuth } from "@/components/ui/providers/require-auth";

type ChatPageProps = {
  params: Promise<{ repoId: string }>;
};

export default function ChatPage({ params }: ChatPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Loading chat…
        </div>
      }
    >
      <ChatPageContent params={params} />
    </Suspense>
  );
}

function ChatPageContent({ params }: ChatPageProps) {
  const { repoId } = use(params);

  return (
    <RequireAuth>
      <ChatView repoId={repoId} />
    </RequireAuth>
  );
}
