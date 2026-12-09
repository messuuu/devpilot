"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useRef, useState } from "react";

import { api, type ChatMessage, type ChatSession } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { streamChatMessage } from "@/lib/stream-chat";
import { toast } from "@/components/ui/toast";

export function useChatSessions(
  repositoryId: string | null,
  enabled = true
) {
  return useQuery({
    queryKey: queryKeys.chat.sessions(repositoryId ?? ""),
    queryFn: () => {
      if (!repositoryId) {
        throw new Error("A repository ID is required");
      }
      return api.listSessions(repositoryId);
    },
    enabled: Boolean(repositoryId) && enabled,
  });
}

export function useChatMessages(sessionId: string | null) {
  return useQuery({
    queryKey: queryKeys.chat.messages(sessionId ?? ""),
    queryFn: () => {
      if (!sessionId) {
        throw new Error("A chat session ID is required");
      }
      return api.getMessages(sessionId);
    },
    enabled: Boolean(sessionId),
  });
}

export function useCreateChatSession(repositoryId: string | null) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (title: string) => {
      if (!repositoryId) {
        throw new Error("A repository ID is required");
      }
      return api.createSession(repositoryId, title);
    },
    onSuccess: (session: ChatSession) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.chat.sessions(session.repositoryId),
      });

      toast.add({
        title: "Chat created",
        description: session.title,
        type: "success",
      });
    },
    onError: (error: Error) => {
      toast.add({
        title: "Could not create chat",
        description: error.message,
        type: "error",
      });
    },
  });
}

export function useSendChatMessage(sessionId: string | null) {
  const queryClient = useQueryClient();
  const abortControllerRef = useRef<AbortController | null>(null);
  const [streamingText, setStreamingText] = useState("");

  const mutation = useMutation({
    mutationFn: async (content: string) => {
      if (!sessionId) {
        throw new Error("A chat session ID is required");
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      setStreamingText("");

      await streamChatMessage(
        sessionId,
        content,
        {
          onUserMessage: (message) => {
            queryClient.setQueryData<ChatMessage[]>(
              queryKeys.chat.messages(sessionId),
              (current = []) => appendIfMissing(current, message)
            );
          },
          onToken: (token) => {
            setStreamingText((current) => current + token);
          },
          onAssistantMessage: (message) => {
            queryClient.setQueryData<ChatMessage[]>(
              queryKeys.chat.messages(sessionId),
              (current = []) => appendIfMissing(current, message)
            );
            setStreamingText("");
          },
        },
        controller.signal
      );
    },

    onError: (error: Error) => {
      if (error.name !== "AbortError") {
        toast.add({
          title: "Could not send message",
          description: error.message,
          type: "error",
        });
      }
    },

    onSettled: () => {
      abortControllerRef.current = null;
      setStreamingText("");

      if (sessionId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.chat.messages(sessionId),
        });
      }
    },
  });

  const sendMessage = useCallback(
    (content: string) => mutation.mutateAsync(content),
    [mutation.mutateAsync]
  );

  const stopStreaming = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return {
    sendMessage,
    stopStreaming,
    streamingText,
    isStreaming: mutation.isPending,
    error: mutation.error,
  };
}

function appendIfMissing(
  messages: ChatMessage[],
  newMessage: ChatMessage
): ChatMessage[] {
  if (messages.some((message) => message.id === newMessage.id)) {
    return messages;
  }

  return [...messages, newMessage];
}