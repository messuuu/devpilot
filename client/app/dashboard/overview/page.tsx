import { AppShell } from "@/components/layout/app-shell";
import { OverviewDashboard } from "@/components/dashboard/overview-dashboard";
import { RequireAuth } from "@/components/ui/providers/require-auth";

export default function OverviewPage() {
  return (
    <RequireAuth>
      <AppShell title="Overview" description="Your repository activity">
        <OverviewDashboard />
      </AppShell>
    </RequireAuth>
  );
}
