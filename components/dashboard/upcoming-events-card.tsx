import { formatDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import type { Event, RsvpResponse } from "@/types/database";

type EventWithRsvp = Event & { myResponse: RsvpResponse | null };

const RSVP_LABEL: Record<RsvpResponse, string> = {
  asiste: "Asiste",
  tal_vez: "Tal vez",
  no_asiste: "No asiste",
};

const RSVP_BADGE: Record<RsvpResponse, string> = {
  asiste: "bg-emerald-500/15 text-emerald-400",
  tal_vez: "bg-amber-500/15 text-amber-400",
  no_asiste: "bg-destructive/15 text-destructive",
};

/** "26 dic", en la misma zona horaria que usa formatDateTime. */
function shortDate(iso: string) {
  return new Intl.DateTimeFormat("es-PA", { day: "numeric", month: "short", timeZone: "America/Bogota" })
    .format(new Date(iso))
    .replace(".", "");
}

export function UpcomingEventsCard({ events }: { events: EventWithRsvp[] }) {
  if (events.length === 0) return null;

  const [next, ...rest] = events;
  const kind = (e: EventWithRsvp) => (e.event_type === "entrenamiento" ? "Entrenamiento" : "Operación");
  const answer = (e: EventWithRsvp) =>
    e.myResponse ? (
      <Badge className={RSVP_BADGE[e.myResponse]} variant="secondary">{RSVP_LABEL[e.myResponse]}</Badge>
    ) : (
      <span className="text-sm text-muted-foreground">Sin marcar todavía</span>
    );

  return (
    <section>
      <h2 className="section-header">Lo próximo</h2>
      <div className="sup-fosforo flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl p-5">
        <p className="font-heading text-[4.6rem]! leading-[0.8]! font-black!">{shortDate(next.start_at)}</p>
        <div className="min-w-48 flex-1">
          <p className="text-lg leading-snug font-semibold">{next.title}</p>
          <p>
            {kind(next)}, {formatDateTime(next.start_at)}
          </p>
        </div>
        {answer(next)}
      </div>
      {rest.length > 0 && (
        <ul className="mt-3.5 divide-y divide-border rounded-2xl bg-card px-5">
          {rest.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3.5">
              <span className="w-38 font-semibold tabular-nums">{formatDateTime(e.start_at)}</span>
              <span className="min-w-40 flex-1">
                {e.title} <span className="text-muted-foreground">{kind(e)}</span>
              </span>
              {answer(e)}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-sm text-muted-foreground">
        Tu respuesta de Discord la carga el mando: avisa tu asistencia por ahí.
      </p>
    </section>
  );
}
