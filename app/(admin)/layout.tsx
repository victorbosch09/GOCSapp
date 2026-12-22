import { after } from "next/server";
import { requireInstructorOrStaff } from "@/lib/data/profile";
import { checkAndNotifyStartedEvents } from "@/lib/events-notify";
import { SidebarShell } from "@/components/sidebar-shell";
import { AdminNav } from "@/components/admin/admin-nav";
import { RealtimeListener } from "@/components/realtime-listener";
import { CommandPalette } from "@/components/command-palette";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireInstructorOrStaff();
  after(() => checkAndNotifyStartedEvents());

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
      <SidebarShell isCommandStaff={profile.is_command_staff} fullWidth>
        <div className="flex flex-col gap-6 lg:flex-row">
          <AdminNav instructorOnly={!profile.is_command_staff} />
          <main id="main-content" className="flex-1 min-w-0">
            {children}
          </main>
        </div>
      </SidebarShell>
    </div>
  );
}
