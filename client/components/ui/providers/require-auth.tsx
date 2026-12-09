"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser } from "@/hooks/use-current-user";

export function RequireAuth({ children }: { children: ReactNode }) {
  const { data: user, isLoading, isError, refetch } = useCurrentUser();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isError && user === null) {
      router.replace("/login");
    }
  }, [isError, isLoading, router, user]);

  if (isLoading || (!isError && !user)) {
    return (
      <main className="flex min-h-svh items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Spinner className="size-6" />
          <p className="text-sm" role="status">
            Loading your workspace...
          </p>
        </div>
      </main>
    );
  }

  if (isError) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center gap-3">
        <p role="alert">Unable to verify your sign-in. Please try again.</p>
        <Button variant="outline" onClick={() => void refetch()}>
          Try again
        </Button>
      </main>
    );
  }

  return children;
}