import { AppShell } from "@/components/layout/app-shell";
import { SettingsDashboard } from "@/components/dashboard/settings-dashboard";
import { RequireAuth } from "@/components/ui/providers/require-auth";

export default function SettingsPage() {
  return (
    <RequireAuth>
      <AppShell title="Settings" description="Your account settings">
        <SettingsDashboard />
      </AppShell>
    </RequireAuth>
  );
}
