import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAttendanceBoard } from "@/lib/data/attendance";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AttendanceMarker } from "@/components/admin/attendance-marker";

export const metadata: Metadata = { title: "Asistencia — Mando G.O.C.S." };

export default async function AdminAsistenciaPage() {
  const board = await getAttendanceBoard();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Asistencia" description="Marca quién estuvo realmente presente en cada entrenamiento u operación." />
      <Card>
        <CardHeader>
          <CardTitle>Cargar asistencia real</CardTitle>
          <CardDescription>
            Se usa para condicionar el sueldo semanal (menos del 50% = sin sueldo esa semana).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AttendanceMarker
            events={board.events}
            rsvps={board.rsvps}
            attendance={board.attendance}
            roster={board.roster}
          />
        </CardContent>
      </Card>
    </div>
  );
}
