"use client";

import { useCurrentUser } from "@/hooks/use-current-user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function SettingsDashboard() {
  const { data: user, isLoading, isError } = useCurrentUser();
  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading account settings…</div>;
  if (isError || !user) return <div className="p-6" role="alert">Could not load your account details.</div>;
  const name = user.displayName || user.githubUsername;
  return <div className="max-w-2xl space-y-6 p-6"><div><h2 className="font-heading text-2xl font-semibold">Settings</h2><p className="text-sm text-muted-foreground">Your connected GitHub account.</p></div><Card><CardHeader className="flex flex-row items-center gap-3"><Avatar>{user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={name} />}<AvatarFallback>{name.slice(0, 1).toUpperCase()}</AvatarFallback></Avatar><div><CardTitle>{name}</CardTitle><p className="text-sm text-muted-foreground">@{user.githubUsername}</p></div></CardHeader><CardContent><p className="text-sm"><span className="text-muted-foreground">GitHub ID </span>{user.githubId}</p></CardContent></Card></div>;
}
