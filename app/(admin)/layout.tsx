import { after } from "next/server";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { checkAndNotifyStartedEvents } from "@/lib/events-notify";
import { SidebarShell } from "@/components/sidebar-shell";
import { RealtimeListener } from "@/components/realtime-listener";
import { CommandPalette } from "@/components/command-palette";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireInstructorOrStaff();
  after(() => checkAndNotifyStartedEvents());

  // Solo para el número junto a "Resumen": postulaciones por aprobar.
  let pendingCount = 0;
  if (profile.is_command_staff) {
    const supabase = await createClient();
    const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("approved", false);
    pendingCount = count ?? 0;
  }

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
      <SidebarShell
        isCommandStaff={profile.is_command_staff}
        instructorOnly={!profile.is_command_staff}
        pendingCount={pendingCount}
        fullWidth
      >
        {children}
      </SidebarShell>
    </div>
  );
}
