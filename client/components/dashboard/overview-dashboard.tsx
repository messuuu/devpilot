"use client";

import Link from "next/link";
import { RiCheckLine, RiGitRepositoryLine, RiLoader4Line } from "@remixicon/react";
import { useRepos } from "@/hooks/use-repo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function OverviewDashboard() {
  const { data: repos = [], isLoading, isError } = useRepos();
  const ready = repos.filter((repo: { indexStatus: string }) => repo.indexStatus === "READY").length;
  const indexing = repos.filter((repo: { indexStatus: string }) => repo.indexStatus === "INDEXING").length;
  const stats = [
    { label: "Repositories", value: repos.length, icon: RiGitRepositoryLine },
    { label: "Indexed", value: ready, icon: RiCheckLine },
    { label: "Indexing", value: indexing, icon: RiLoader4Line },
  ];

  return <div className="space-y-6 p-6">
    <div><h2 className="font-heading text-2xl font-semibold">Overview</h2><p className="text-sm text-muted-foreground">A quick look at your connected repositories.</p></div>
    {isError && <p role="alert" className="text-sm text-destructive">Could not load repository statistics.</p>}
    <div className="grid gap-4 sm:grid-cols-3">{stats.map(({ label, value, icon: Icon }) => <Card key={label}><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium">{label}</CardTitle><Icon className="size-4 text-muted-foreground" /></CardHeader><CardContent>{isLoading ? <Skeleton className="h-8 w-14" /> : <p className="text-2xl font-semibold">{value}</p>}</CardContent></Card>)}</div>
    <Link className="text-sm underline underline-offset-4" href="/dashboard/repos">View repositories</Link>
  </div>;
}
