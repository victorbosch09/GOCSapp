import { formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AttendanceHistoryEntry } from "@/lib/data/attendance";

const STATUS_COLOR: Record<AttendanceHistoryEntry["status"], string> = {
  asistio: "bg-(--fosforo)",
  falto: "bg-(--rojo)",
  sin_marcar: "border-2 border-muted-foreground",
};

const STATUS_LABEL: Record<AttendanceHistoryEntry["status"], string> = {
  asistio: "Asistió",
  falto: "Faltó",
  sin_marcar: "Sin marcar",
};

export function AttendanceHeatmap({ history }: { history: AttendanceHistoryEntry[] }) {
  if (history.length === 0) {
    return null;
  }

  const attended = history.filter((h) => h.status === "asistio").length;
  const marked = history.filter((h) => h.status !== "sin_marcar").length;
  const pct = marked > 0 ? Math.round((attended / marked) * 100) : 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mi historial de asistencia</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="stat-number text-[4rem]!">{pct} %</span>
          <span className="text-muted-foreground">
            de asistencia sobre lo marcado, en tus últimos {history.length} eventos oficiales
          </span>
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {history.map((h) => {
            const text = `${h.title}, ${formatDate(h.startAt)}: ${STATUS_LABEL[h.status]}`;
            return (
              <li key={h.eventId} title={text} className={`size-6 shrink-0 rounded-[5px] ${STATUS_COLOR[h.status]}`}>
                <span className="sr-only">{text}</span>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muted-foreground" aria-hidden="true">
          {(["asistio", "falto", "sin_marcar"] as const).map((k) => (
            <span key={k} className="flex items-center gap-2">
              <span className={`size-3.5 rounded-[4px] ${STATUS_COLOR[k]}`} /> {STATUS_LABEL[k]}
            </span>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
