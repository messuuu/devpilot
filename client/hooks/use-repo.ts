"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { toast } from "@/components/ui/toast";
import { api, type Repository } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";

const INDEXING_POLL_MS = 2000;

function hasIndexingRepos(
  repositories: Repository[] | undefined
): boolean {
  return (
    repositories?.some(
      (repository) => repository.indexStatus === "INDEXING"
    ) ?? false
  );
}

function updateRepoInListCache(
  queryClient: QueryClient,
  updatedRepository: Repository
): void {
  queryClient.setQueryData<Repository[]>(
    queryKeys.repos.list(),
    (currentRepositories) => {
      if (!currentRepositories) {
        return currentRepositories;
      }

      return currentRepositories.map((repository) =>
        repository.id === updatedRepository.id
          ? updatedRepository
          : repository
      );
    }
  );
}

export function useRepos() {
  return useQuery<Repository[]>({
    queryKey: queryKeys.repos.list(),
    queryFn: async () => {
      const repositories = await api.listRepos(false);

      if (repositories.length === 0) {
        return api.listRepos(true);
      }

      return repositories;
    },
    staleTime: 30_000,
    refetchInterval: (query) =>
      hasIndexingRepos(query.state.data)
        ? INDEXING_POLL_MS
        : false,
  });
}

export function useRepository(repositoryId: string) {
  return useQuery<Repository>({
    queryKey: queryKeys.repos.detail(repositoryId),
    queryFn: () => api.getRepo(repositoryId),
    enabled: Boolean(repositoryId),
  });
}

export function useIndexStatus(repositoryId: string) {
  return useQuery({
    queryKey: queryKeys.repos.status(repositoryId),
    queryFn: () => api.indexStatus(repositoryId),
    enabled: Boolean(repositoryId),
    refetchInterval: (query) =>
      query.state.data?.status === "INDEXING" ? 1500 : false,
  });
}

export function useStartIndexing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (repositoryId: string) =>
      api.startIndex(repositoryId),

    onSuccess: (repository) => {
      queryClient.setQueryData(
        queryKeys.repos.detail(repository.id),
        repository
      );

      updateRepoInListCache(queryClient, repository);

      void queryClient.invalidateQueries({
        queryKey: queryKeys.repos.status(repository.id),
      });

      toast.add({
        title: "Indexing started",
        description: `Indexing ${repository.fullName}…`,
        type: "loading",
      });
    },

    onError: (error: Error) => {
      toast.add({
        title: "Could not start indexing",
        description: error.message,
        type: "error",
      });
    },
  });
}

export function useRefreshRepos() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.listRepos(true),

    onMutate: () => {
      toast.add({
        title: "Syncing repositories",
        description: "Fetching the latest repositories from GitHub…",
        type: "loading",
      });
    },

    onSuccess: (repositories) => {
      queryClient.setQueryData(
        queryKeys.repos.list(),
        repositories
      );

      toast.add({
        title: "Sync successful",
        description: `${repositories.length} repositories loaded`,
        type: "success",
      });
    },

    onError: (error: Error) => {
      toast.add({
        title: "Sync failed",
        description: error.message || "Could not sync repositories",
        type: "error",
      });
    },
  });
}

export function getRepoProgress(
  repository: Pick<Repository, "filesProcessed" | "filesTotal">
): number {
  const { filesProcessed, filesTotal } = repository;

  if (
    !Number.isFinite(filesProcessed) ||
    !Number.isFinite(filesTotal) ||
    filesTotal <= 0
  ) {
    return 0;
  }

  return Math.min(
    100,
    Math.round((filesProcessed / filesTotal) * 100)
  );
}