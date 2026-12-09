"use client";

import { RiRefreshLine, RiSearchLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { IndexStatus } from "@/lib/api";

type FilterStatus = "ALL" | IndexStatus;

type DashboardHeaderProps = {
  search: string;
  onSearchChange: (value: string) => void;
  visibility: "all" | "public" | "private";
  onVisibilityChange: (value: "all" | "public" | "private") => void;
  status: FilterStatus;
  onStatusChange: (value: FilterStatus) => void;
  totalCount: number;
  readyCount: number;
  onSync: () => void;
  isSyncing: boolean;
};

export function DashboardHeader(props: DashboardHeaderProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-heading text-2xl font-semibold">Repositories</h2>
        <p className="text-sm text-muted-foreground">Browse and index your GitHub repositories.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <RiSearchLine className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Search repositories" />
        </div>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={props.visibility} onChange={(event) => props.onVisibilityChange(event.target.value as DashboardHeaderProps["visibility"])}>
          <option value="all">All visibility</option><option value="public">Public</option><option value="private">Private</option>
        </select>
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={props.status} onChange={(event) => props.onStatusChange(event.target.value as FilterStatus)}>
          <option value="ALL">All statuses</option><option value="PENDING">Pending</option><option value="INDEXING">Indexing</option><option value="READY">Ready</option><option value="FAILED">Failed</option>
        </select>
        <Button onClick={props.onSync} disabled={props.isSyncing}>
          <RiRefreshLine className={`mr-2 size-4 ${props.isSyncing ? "animate-spin" : ""}`} />
          {props.isSyncing ? "Syncing…" : "Sync repositories"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{props.totalCount} repositories · {props.readyCount} indexed</p>
    </section>
  );
}
