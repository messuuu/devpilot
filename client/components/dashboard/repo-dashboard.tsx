"use client";

import { useMemo, useState } from "react";
import { RiFolder2Line } from "@remixicon/react";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { RepoCard } from "@/components/dashboard/repo-card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefreshRepos, useRepos } from "@/hooks/use-repo";
import type { IndexStatus, Repository } from "@/lib/api";

type FilterStatus = "ALL" | IndexStatus;
type Visibility = "all" | "public" | "private";

export function RepoDashboard() {
  const reposQuery = useRepos();
  const refresh = useRefreshRepos();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<FilterStatus>("ALL");
  const [visibility, setVisibility] = useState<Visibility>("all");

  const repositories = useMemo<Repository[]>(
    () => reposQuery.data ?? [],
    [reposQuery.data]
  );
  const query = search.trim().toLowerCase();

  const filteredRepositories = useMemo(() => {
    return repositories.filter((repo) => {
      if (status !== "ALL" && repo.indexStatus !== status) {
        return false;
      }

      if (visibility === "private" && !repo.isPrivate) {
        return false;
      }

      if (visibility === "public" && repo.isPrivate) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        repo.fullName.toLowerCase().includes(query) ||
        (repo.description ?? "").toLowerCase().includes(query) ||
        (repo.language ?? "").toLowerCase().includes(query)
      );
    });
  }, [repositories, query, status, visibility]);

  const readyCount = repositories.filter(
    (repo) => repo.indexStatus === "READY"
  ).length;

  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <DashboardHeader
        search={search}
        onSearchChange={setSearch}
        visibility={visibility}
        onVisibilityChange={setVisibility}
        status={status}
        onStatusChange={setStatus}
        totalCount={repositories.length}
        readyCount={readyCount}
        onSync={() => refresh.mutate()}
        isSyncing={refresh.isPending || reposQuery.isFetching}
      />

      <section className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        {reposQuery.isLoading && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-40 rounded-xl" />
            ))}
          </div>
        )}

        {reposQuery.isError && (
          <Empty className="min-h-64 border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiFolder2Line />
              </EmptyMedia>
              <EmptyTitle>Could not load repositories</EmptyTitle>
              <EmptyDescription>
                {reposQuery.error instanceof Error
                  ? reposQuery.error.message
                  : "There was a problem loading your GitHub repositories."}
              </EmptyDescription>
            </EmptyHeader>
            <Button
              variant="outline"
              onClick={() => void reposQuery.refetch()}
            >
              Try again
            </Button>
          </Empty>
        )}

        {reposQuery.isSuccess && filteredRepositories.length === 0 && (
          <Empty className="min-h-64 border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <RiFolder2Line />
              </EmptyMedia>
              <EmptyTitle>
                {repositories.length === 0
                  ? "No repositories yet"
                  : "No repositories match"}
              </EmptyTitle>
              <EmptyDescription>
                {repositories.length === 0
                  ? "Sync your GitHub account to load your repositories."
                  : "Try clearing the search or changing the filters."}
              </EmptyDescription>
            </EmptyHeader>
            {repositories.length === 0 && (
              <Button
                onClick={() => refresh.mutate()}
                disabled={refresh.isPending}
              >
                {refresh.isPending ? "Syncing…" : "Sync repositories"}
              </Button>
            )}
          </Empty>
        )}

        {reposQuery.isSuccess && filteredRepositories.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredRepositories.map((repo) => (
              <RepoCard key={repo.id} repo={repo} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
