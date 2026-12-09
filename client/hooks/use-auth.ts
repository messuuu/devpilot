"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { api, ApiError, getGithubLoginUrl, type User } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

async function fetchCurrentUser(signal?: AbortSignal): Promise<User | null> {
  try {
    return await api.me(signal);
  } catch (error) {
    // A 401 means the visitor is simply not signed in yet.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export function useAuth() {
  const queryClient = useQueryClient();
  const router = useRouter();

  const userQuery = useQuery<User | null>({
    queryKey: queryKeys.auth.me(),
    queryFn: ({ signal }) => fetchCurrentUser(signal),
    retry: false,
  });

  const logoutMutation = useMutation({
    mutationFn: () => api.logout(),
    onSuccess: async () => {
      queryClient.setQueryData(queryKeys.auth.me(), null);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.repos.all }),
        queryClient.cancelQueries({ queryKey: queryKeys.chat.all }),
      ]);
      queryClient.removeQueries({ queryKey: queryKeys.repos.all });
      queryClient.removeQueries({ queryKey: queryKeys.chat.all });
      router.replace("/login");
    },
  });

  function login() {
    window.location.assign(getGithubLoginUrl());
  }

  return {
    user: userQuery.data ?? null,
    isLoading: userQuery.isLoading,
    isError: userQuery.isError,
    error: userQuery.error,
    refetchUser: userQuery.refetch,
    login,
    logout: logoutMutation.mutate,
    logoutAsync: logoutMutation.mutateAsync,
    isLoggingOut: logoutMutation.isPending,
    logoutError: logoutMutation.error,
  };
}
