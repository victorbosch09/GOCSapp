import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAllEventsAdmin } from "@/lib/data/admin";
import { getOperatorsForSelect } from "@/lib/actions/events";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { EventAdmin } from "@/components/admin/event-form";
import { CalendarGrid } from "@/components/calendar/calendar-grid";
import { CreateEventForm } from "@/components/calendar/create-event-form";

export const metadata: Metadata = { title: "Calendario — Mando G.O.C.S." };

export default async function AdminCalendarioPage() {
  const [events, instructors] = await Promise.all([
    getAllEventsAdmin(),
    getOperatorsForSelect(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Calendario" description="Entrenamientos, operaciones y fechas de pago.">
        <CreateEventForm instructors={instructors} />
      </PageHeader>

      {/* Vista calendario igual que la de los soldados */}
      <CalendarGrid
        initialEvents={events as unknown as Parameters<typeof CalendarGrid>[0]["initialEvents"]}
        currentUserId=""
        isCommandStaff={true}
      />

      {/* Tabla CRUD completa para mando */}
      <Card>
        <CardHeader>
          <CardTitle>Gestión de eventos</CardTitle>
          <CardDescription>Editar y eliminar eventos existentes.</CardDescription>
        </CardHeader>
        <CardContent>
          <EventAdmin events={events} />
        </CardContent>
      </Card>
    </div>
  );
}
