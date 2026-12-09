"use client";

import { AlertCircle, Loader2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import {
  getRepoProgress,
  useStartIndexing,
} from "@/hooks/use-repo";
import type {
  IndexStatusResponse,
  Repository,
} from "@/lib/api";

type IndexingStateProps = {
  repo: Repository;
  status?: IndexStatusResponse;
};

export function IndexingState({
  repo,
  status,
}: IndexingStateProps) {
  const indexMutation = useStartIndexing();

  const indexStatus = status?.status ?? repo.indexStatus;
  const filesProcessed =
    status?.filesProcessed ?? repo.filesProcessed;
  const filesTotal = status?.filesTotal ?? repo.filesTotal;
  const chunkCount = status?.chunkCount ?? repo.chunkCount ?? 0;
  const errorMessage =
    status?.errorMessage ?? repo.errorMessage;
  const progress = getRepoProgress({
    filesProcessed,
    filesTotal,
  });

  if (indexStatus === "READY") {
    return null;
  }

  if (indexStatus === "FAILED") {
    return (
      <Empty className="h-full border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle className="text-destructive" />
          </EmptyMedia>

          <EmptyTitle>Indexing failed</EmptyTitle>

          <EmptyDescription>
            {errorMessage ||
              "Something went wrong while indexing this repository."}
          </EmptyDescription>
        </EmptyHeader>

        <Button
          onClick={() => indexMutation.mutate(repo.id)}
          disabled={indexMutation.isPending}
        >
          {indexMutation.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <RotateCcw />
          )}
          Retry indexing
        </Button>
      </Empty>
    );
  }

  if (indexStatus === "PENDING") {
    return (
      <Empty className="h-full border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <RotateCcw />
          </EmptyMedia>

          <EmptyTitle>Repository not indexed yet</EmptyTitle>

          <EmptyDescription>
            Start indexing {repo.fullName} to prepare it for chat.
          </EmptyDescription>
        </EmptyHeader>

        <Button
          onClick={() => indexMutation.mutate(repo.id)}
          disabled={indexMutation.isPending}
        >
          {indexMutation.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            <RotateCcw />
          )}
          {indexMutation.isPending
            ? "Starting indexing…"
            : "Start indexing"}
        </Button>
      </Empty>
    );
  }

  return (
    <Empty className="h-full border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Loader2 className="animate-spin" />
        </EmptyMedia>

        <EmptyTitle>Indexing {repo.fullName}</EmptyTitle>

        <EmptyDescription>
          {filesTotal > 0
            ? `${filesProcessed} of ${filesTotal} files processed · ${chunkCount} chunks embedded`
            : "Fetching repository files and preparing embeddings…"}
        </EmptyDescription>
      </EmptyHeader>

      <div className="w-full max-w-sm space-y-2">
        <Progress value={progress} />

        <p className="text-center text-xs text-muted-foreground">
          You can leave this page open. Chat will be available when indexing
          finishes.
        </p>
      </div>
    </Empty>
  );
}