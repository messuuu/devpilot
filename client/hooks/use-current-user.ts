"use client";

import { useQuery } from "@tanstack/react-query";
import { api, ApiError, type User } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

export type CurrentUser = User;

export function useCurrentUser() {
  return useQuery<CurrentUser | null>({
    queryKey: queryKeys.auth.me(),
    queryFn: async ({ signal }) => {
      try {
        return await api.me(signal);
      } catch (error) {
        // A visitor who has not logged in is an expected state.
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    retry: false,
  });
}
