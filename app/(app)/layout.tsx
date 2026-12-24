import { after } from "next/server";
import { getCurrentProfile, noAdminExistsYet } from "@/lib/data/profile";
import { getUnreadNotificationCount } from "@/lib/data/dashboard";
import { checkAndNotifyStartedEvents } from "@/lib/events-notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { SidebarShell } from "@/components/sidebar-shell";
import { PendingApprovalScreen } from "@/components/pending-approval-screen";
import { RealtimeListener } from "@/components/realtime-listener";
import { CommandPalette } from "@/components/command-palette";
import { SeasonalBanner } from "@/components/portal/seasonal-banner";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();

  after(() => checkAndNotifyStartedEvents());
  after(() => {
    const admin = createAdminClient();
    admin.from("profiles").update({ last_seen_at: new Date().toISOString() }).eq("id", profile.id).then(() => {});
  });

  if (!profile.approved) {
    const showFounderClaim = !profile.is_command_staff && (await noAdminExistsYet());
    return <PendingApprovalScreen callsign={profile.callsign} showFounderClaim={showFounderClaim} />;
  }

  const unreadCount = await getUnreadNotificationCount();

  return (
    <div className="portal flex min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-3 focus-visible:py-2 focus-visible:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <RealtimeListener profileId={profile.id} />
      <CommandPalette isCommandStaff={profile.is_command_staff} />
      <SidebarShell isCommandStaff={profile.is_command_staff} unreadCount={unreadCount}>
        <SeasonalBanner />
        {children}
      </SidebarShell>
    </div>
  );
}
