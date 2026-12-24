import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getCurrentProfile } from "@/lib/data/profile";
import { getUpcomingEvents } from "@/lib/data/events";
import { getOperatorsForSelect } from "@/lib/actions/events";
import { getAttendanceBoard } from "@/lib/data/attendance";
import { CalendarGrid } from "@/components/calendar/calendar-grid";
import { CreateEventForm } from "@/components/calendar/create-event-form";
import { AttendanceBoard } from "@/components/attendance/attendance-board";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = { title: "Calendario & Asistencia — G.O.C.S." };

export default async function CalendarioPage() {
  const profile = await getCurrentProfile();
  const [events, instructors, board] = await Promise.all([
    getUpcomingEvents(),
    profile.is_command_staff ? getOperatorsForSelect() : Promise.resolve([]),
    getAttendanceBoard(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Calendario" description="Entrenamientos, operaciones y control de presencia del clan.">
        {profile.is_command_staff && <CreateEventForm instructors={instructors} />}
      </PageHeader>

      {/* Tabs */}
      <Tabs defaultValue="calendario">
        <TabsList>
          <TabsTrigger value="calendario">Calendario</TabsTrigger>
          <TabsTrigger value="asistencia">Asistencia</TabsTrigger>
        </TabsList>

        <TabsContent value="calendario" className="mt-4">
          <CalendarGrid
            initialEvents={events as unknown as Parameters<typeof CalendarGrid>[0]["initialEvents"]}
            currentUserId={profile.id}
            isCommandStaff={profile.is_command_staff}
          />
        </TabsContent>

        <TabsContent value="asistencia" className="mt-4">
          <p className="mb-5">
            <strong className="font-semibold">Menos del 50 % de asistencia semanal es sueldo retenido.</strong>{" "}
            <span className="text-muted-foreground">El mando registra la asistencia real después de cada actividad.</span>
          </p>
          <AttendanceBoard
            events={board.events}
            rsvps={board.rsvps}
            attendance={board.attendance}
            roster={board.roster}
            currentProfileId={profile.id}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
