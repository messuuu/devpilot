"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { Spinner } from "@/components/ui/spinner";
import { useCurrentUser } from "@/hooks/use-current-user";

export default function AuthCallbackPage() {
  const router = useRouter();
  const { data: user, isLoading, isError } = useCurrentUser();

  useEffect(() => {
    if (isLoading) return;

    if (isError || !user) {
      router.replace("/login?error=oauth_failed");
      return;
    }

    router.replace("/dashboard");
  }, [isError, isLoading, router, user]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 bg-background text-muted-foreground">
      <Spinner className="size-8" />
      <p role="status">Finishing GitHub sign-in…</p>
    </main>
  );
}
