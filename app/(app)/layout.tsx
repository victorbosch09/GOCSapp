import { after } from "next/server";
import { getCurrentProfile, noAdminExistsYet } from "@/lib/data/profile";
import { getUnreadNotificationCount } from "@/lib/data/dashboard";
import { checkAndNotifyStartedEvents } from "@/lib/events-notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { AppNav } from "@/components/app-nav";
import { PendingApprovalScreen } from "@/components/pending-approval-screen";
import { RealtimeListener } from "@/components/realtime-listener";
import { CommandPalette } from "@/components/command-palette";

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
    <div className="flex min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-primary focus-visible:px-3 focus-visible:py-2 focus-visible:text-primary-foreground"
      >
        Saltar al contenido
      </a>
      <RealtimeListener profileId={profile.id} />
      <CommandPalette isCommandStaff={profile.is_command_staff} />
      <AppNav isCommandStaff={profile.is_command_staff} unreadCount={unreadCount} />
      {/* Desktop: offset for sidebar. Mobile: offset for top bar + bottom tab bar */}
      <main
        id="main-content"
        className="flex-1 lg:ml-56 px-4 pb-24 lg:pb-8 pt-16 lg:pt-8 max-w-full"
      >
        {/* ── Christmas holiday banner ── */}
        <div
          className="relative overflow-hidden rounded-xl mb-6 px-5 py-3 flex items-center gap-3"
          style={{
            background: "linear-gradient(135deg, oklch(0.14 0.03 160), oklch(0.20 0.04 155), oklch(0.14 0.025 25 / 30%))",
            border: "1px solid oklch(0.42 0.14 155 / 35%)",
            boxShadow: "0 0 30px oklch(0.42 0.14 155 / 12%), inset 0 0 60px oklch(0.52 0.20 25 / 5%)",
          }}
        >
          {/* Background snowflakes */}
          <span className="absolute right-6 top-1 text-2xl opacity-20 select-none pointer-events-none">❄</span>
          <span className="absolute right-16 bottom-1 text-lg opacity-15 select-none pointer-events-none">❄</span>
          <span className="absolute right-28 top-0.5 text-sm opacity-10 select-none pointer-events-none">❄</span>
          {/* Tree emoji */}
          <span className="text-2xl shrink-0">🎄</span>
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "oklch(0.78 0.18 85)" }}>
              Navidad 2026
            </span>
            <span className="text-sm font-medium text-foreground/80 truncate">
              ¡Felices fiestas, operador! El cuartel está de fiesta.
            </span>
          </div>
          <span className="ml-auto text-2xl shrink-0">🎁</span>
        </div>

        <div className="mx-auto max-w-5xl">
          {children}
        </div>
      </main>
    </div>
  );
}
