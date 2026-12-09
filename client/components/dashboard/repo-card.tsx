"use client";

import { useRouter } from "next/navigation";
import {
  RiChat3Line,
  RiExternalLinkLine,
  RiGitBranchLine,
  RiLockLine,
  RiSparklingLine,
} from "@remixicon/react";

import { IndexErrorAlert } from "@/components/dashboard/index-error-alert";
import { LanguageBadge } from "@/components/dashboard/language-badge";
import { IndexStatusBadge } from "@/components/dashboard/repo-status";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { getRepoProgress, useStartIndexing } from "@/hooks/use-repo";
import type { Repository } from "@/lib/api";
import { cn } from "@/lib/utils";

export function RepoCard({ repo }: { repo: Repository }) {
  const router = useRouter();
  const indexMutation = useStartIndexing();
  const isIndexing = repo.indexStatus === "INDEXING" || indexMutation.isPending;
  const isFailed = repo.indexStatus === "FAILED";
  const progress = getRepoProgress(repo);

  function openChat() {
    router.push(`/chat/${repo.id}`);
  }

  function handlePrimaryAction() {
    if (repo.indexStatus === "READY") {
      openChat();
      return;
    }

    // Indexing runs asynchronously. Stay on the dashboard so the user can
    // watch progress; chat opens when the repository reaches READY.
    indexMutation.mutate(repo.id);
  }

  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md",
        isFailed
          ? "border-destructive/40 hover:border-destructive/60"
          : "hover:border-foreground/20"
      )}
    >
      <div className="flex items-start justify-between gap-3 border-b p-4">
        <div className="flex min-w-0 items-start gap-3">
          <LanguageBadge
            language={repo.language}
            showLabel={false}
            iconSize="md"
          />
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{repo.owner}</p>
            <h3 className="truncate font-medium" title={repo.name}>{repo.name}</h3>
          </div>
        </div>
        <IndexStatusBadge status={repo.indexStatus} />
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
          {repo.description || "No description provided."}
        </p>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
            {repo.isPrivate ? <RiLockLine className="size-3" /> : <RiGitBranchLine className="size-3" />}
            {repo.isPrivate ? "Private" : repo.defaultBranch || "main"}
          </span>
          {repo.isPrivate && repo.defaultBranch && (
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1">
              <RiGitBranchLine className="size-3" />{repo.defaultBranch}
            </span>
          )}
          {typeof repo.chunkCount === "number" && repo.chunkCount > 0 && (
            <span className="rounded-md bg-muted px-2 py-1">{repo.chunkCount} chunks</span>
          )}
        </div>

        {isIndexing && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2"><Spinner /> Indexing files</span>
              <span>{progress}%</span>
            </div>
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground">
              {repo.filesProcessed} of {repo.filesTotal} files processed
            </p>
          </div>
        )}

        {isFailed && repo.errorMessage && (
          <IndexErrorAlert message={repo.errorMessage} />
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
          {repo.htmlUrl ? (
              <Button
                size="sm"
                variant="ghost"
                nativeButton={false}
                render={<a href={repo.htmlUrl} target="_blank" rel="noreferrer" />}
              >
              <RiExternalLinkLine className="mr-1 size-4" /> GitHub
            </Button>
          ) : <span />}

          <div className="flex items-center gap-2">
            {repo.indexStatus === "READY" && (
              <Button size="sm" variant="outline" onClick={openChat}>
                <RiChat3Line className="mr-1 size-4" /> Chat
              </Button>
            )}
            <Button
              size="sm"
              onClick={handlePrimaryAction}
              disabled={isIndexing}
            >
              {isIndexing ? <Spinner className="mr-1" /> : <RiSparklingLine className="mr-1 size-4" />}
              {repo.indexStatus === "READY" ? "Open" : isFailed ? "Retry index" : "Index"}
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
