"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RsvpButtons } from "@/components/calendar/rsvp-buttons";
import { useNow } from "@/lib/hooks/use-now";
import { downloadIcsEvent } from "@/lib/ics";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Event, EventType, RsvpResponse } from "@/types/database";

/** Etiquetas del calendario: bloque relleno, salvo pago, que va solo con borde. */
const TYPE_COLOR: Record<EventType, string> = {
  entrenamiento: "bg-blue-500 text-background",
  operacion: "bg-primary text-white",
  pago: "text-emerald-400 inset-ring inset-ring-emerald-500",
  otro: "bg-secondary text-foreground",
};

const TYPE_BADGE: Record<EventType, string> = {
  entrenamiento: "bg-blue-500/15 text-blue-400",
  operacion: "bg-destructive/15 text-destructive",
  pago: "bg-emerald-500/15 text-emerald-400",
  otro: "bg-muted text-muted-foreground",
};

const TYPE_LABEL: Record<EventType, string> = {
  entrenamiento: "Entrenamiento",
  operacion: "Operación",
  pago: "Pago",
  otro: "Otro",
};

const DAY_NAMES = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

type EventWithInstructor = Event & {
  instructor?: { id: string; callsign: string } | null;
};

type RsvpMap = Record<string, RsvpResponse | null>;

export function CalendarGrid({
  initialEvents,
  currentUserId,
  isCommandStaff,
}: {
  initialEvents: EventWithInstructor[];
  currentUserId: string;
  isCommandStaff: boolean;
}) {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [events, setEvents] = useState<EventWithInstructor[]>(initialEvents);
  const [selected, setSelected] = useState<EventWithInstructor | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [rsvpMap, setRsvpMap] = useState<RsvpMap>({});
  const [mode, setMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("calendar-events")
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, () => {
        // Refetch on any event change
        supabase
          .from("events")
          .select("*, instructor:profiles!events_instructor_id_fkey(id, callsign)")
          .order("start_at", { ascending: true })
          .then(({ data }) => { if (data) setEvents(data as unknown as EventWithInstructor[]); });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  // Load own RSVPs for visible events
  useEffect(() => {
    const supabase = createClient();
    const ids = events.map((e) => e.id);
    if (ids.length === 0) return;
    supabase
      .from("event_rsvps")
      .select("event_id, response")
      .eq("profile_id", currentUserId)
      .in("event_id", ids)
      .then(({ data }) => {
        const map: RsvpMap = {};
        (data ?? []).forEach((r) => { map[r.event_id] = r.response as RsvpResponse; });
        setRsvpMap(map);
      });
  }, [events, currentUserId]);

  function handleRsvpUpdate(eventId: string, response: RsvpResponse) {
    setRsvpMap((prev) => ({ ...prev, [eventId]: response }));
  }

  // Build grid days for the current month
  const firstDay = new Date(viewYear, viewMonth, 1);
  const lastDay = new Date(viewYear, viewMonth + 1, 0);
  // Monday-first offset (getDay: 0=Sun → offset 6, 1=Mon → offset 0, etc.)
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + lastDay.getDate()) / 7) * 7;

  const cells: (number | null)[] = [
    ...Array(startOffset).fill(null),
    ...Array.from({ length: lastDay.getDate() }, (_, i) => i + 1),
    ...Array(totalCells - startOffset - lastDay.getDate()).fill(null),
  ];

  function eventsForDay(day: number) {
    return events.filter((e) => {
      const d = new Date(e.start_at);
      return d.getFullYear() === viewYear && d.getMonth() === viewMonth && d.getDate() === day;
    });
  }

  const isToday = (day: number) =>
    day === today.getDate() && viewMonth === today.getMonth() && viewYear === today.getFullYear();

  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear((y) => y - 1); }
    else setViewMonth((m) => m - 1);
  }
  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear((y) => y + 1); }
    else setViewMonth((m) => m + 1);
  }

  // En pantalla ancha el detalle va al lado del mes; en el resto, en un diálogo.
  function openEvent(ev: (typeof events)[number]) {
    setSelected(ev);
    if (!window.matchMedia("(min-width: 1280px)").matches) setDialogOpen(true);
  }
  const panelEvent = selected ?? events.find((e) => new Date(e.start_at) > today) ?? null;

  const monthEvents = events.filter((e) => {
    const d = new Date(e.start_at);
    return d.getFullYear() === viewYear && d.getMonth() === viewMonth;
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="icon" onClick={prevMonth} aria-label="Mes anterior">
            <ChevronLeft className="size-5" />
          </Button>
          <h2 className="min-w-40 text-center text-[1.85rem] leading-none" aria-live="polite">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
          <Button variant="outline" size="icon" onClick={nextMonth} aria-label="Mes siguiente">
            <ChevronRight className="size-5" />
          </Button>
        </div>
        <div role="group" aria-label="Vista del calendario" className="flex divide-x divide-input overflow-hidden rounded-[0.625rem] border border-input">
          {(["grid", "list"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={cn("min-h-11 px-4 text-sm", mode === m ? "bg-foreground font-semibold text-background" : "text-muted-foreground hover:text-foreground")}
            >
              {m === "grid" ? "Mes" : "Lista"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          {mode === "grid" ? (
            <>
              {/* Mes completo, desde tableta */}
              <div className="hidden md:block">
                <div className="mb-2 grid grid-cols-7 gap-1.5">
                  {DAY_NAMES.map((d) => (
                    <div key={d} className="px-2 text-sm text-muted-foreground">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {cells.map((day, idx) => {
                    const dayEvents = day ? eventsForDay(day) : [];
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "min-h-26 min-w-0 rounded-xl bg-card p-2",
                          !day && "opacity-40",
                          day && isToday(day) && "outline-2 -outline-offset-2 outline-foreground"
                        )}
                      >
                        {day && (
                          <>
                            <span className={cn("inline-block rounded-md text-sm font-semibold tabular-nums", isToday(day) && "bg-foreground px-1.5 text-background")}>
                              {day}
                            </span>
                            <div className="mt-1.5 flex flex-col gap-1">
                              {dayEvents.slice(0, 3).map((ev) => (
                                <button
                                  key={ev.id}
                                  type="button"
                                  title={ev.title}
                                  onClick={() => openEvent(ev)}
                                  className={cn("w-full truncate rounded-md px-1.5 py-1 text-left text-xs font-semibold", TYPE_COLOR[ev.event_type])}
                                >
                                  {ev.title}
                                </button>
                              ))}
                              {dayEvents.length > 3 && (
                                <button type="button" onClick={() => setMode("list")} className="px-1.5 text-left text-xs text-muted-foreground underline">
                                  {dayEvents.length - 3} más
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {(Object.keys(TYPE_LABEL) as EventType[]).map((t) => (
                    <span key={t} className={cn("rounded-full px-2.5 py-0.5 text-sm font-medium", TYPE_COLOR[t])}>{TYPE_LABEL[t]}</span>
                  ))}
                </div>
              </div>
              {/* En el teléfono, solo los días con eventos */}
              <div className="md:hidden">
                <EventRows events={monthEvents} onOpen={openEvent} />
              </div>
            </>
          ) : (
            <EventRows events={monthEvents} onOpen={openEvent} />
          )}
        </div>

        <aside className="hidden rounded-2xl bg-card p-5 xl:block" aria-label="Detalle del evento">
          {panelEvent ? (
            <EventDetail
              event={panelEvent}
              rsvp={rsvpMap[panelEvent.id] ?? null}
              onRsvp={(r) => handleRsvpUpdate(panelEvent.id, r)}
              heading={<h3 className="text-[2.1rem] leading-none">{panelEvent.title}</h3>}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Elige un evento para ver el detalle.</p>
          )}
        </aside>
      </div>

      <Dialog open={dialogOpen && !!selected} onOpenChange={setDialogOpen}>
        {selected && (
          <DialogContent className="max-w-md" aria-describedby={undefined}>
            <DialogHeader className="sr-only">
              <DialogTitle>{selected.title}</DialogTitle>
            </DialogHeader>
            <EventDetail
              event={selected}
              rsvp={rsvpMap[selected.id] ?? null}
              onRsvp={(r) => handleRsvpUpdate(selected.id, r)}
              heading={<p className="font-heading pr-6 text-[2.1rem] leading-none" aria-hidden="true">{selected.title}</p>}
            />
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

function EventRows({ events, onOpen }: { events: EventWithInstructor[]; onOpen: (ev: EventWithInstructor) => void }) {
  const now = useNow();
  if (events.length === 0) return <p className="rounded-2xl bg-card p-5 text-sm text-muted-foreground">No hay eventos este mes.</p>;
  return (
    <ul className="flex flex-col gap-2.5">
      {events.map((ev) => {
        const d = new Date(ev.start_at);
        return (
          <li key={ev.id}>
            <button
              type="button"
              onClick={() => onOpen(ev)}
              className="flex w-full items-center gap-4 rounded-2xl bg-card p-4 text-left transition-colors hover:bg-secondary"
            >
              <span className="w-10 shrink-0 text-center">
                <span className={cn("font-heading block text-[2.1rem] leading-none tabular-nums", d.getTime() < now && "text-muted-foreground")}>{d.getDate()}</span>
                <span className="text-xs text-muted-foreground">{DAY_NAMES[(d.getDay() + 6) % 7]}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{ev.title}</span>
                <span className="block text-sm text-muted-foreground">
                  {formatDateTime(ev.start_at)}
                </span>
                {ev.instructor && <span className="block text-sm text-muted-foreground">Instructor: {ev.instructor.callsign}</span>}
              </span>
              <Badge className={TYPE_BADGE[ev.event_type]} variant="secondary">{TYPE_LABEL[ev.event_type]}</Badge>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function EventDetail({
  event,
  rsvp,
  onRsvp,
  heading,
}: {
  event: EventWithInstructor;
  rsvp: RsvpResponse | null;
  onRsvp: (r: RsvpResponse) => void;
  heading: React.ReactNode;
}) {
  const now = useNow();
  const past = new Date(event.start_at).getTime() < now;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-2.5">
        <div className="flex gap-2">
          <Badge className={TYPE_BADGE[event.event_type]} variant="secondary">{TYPE_LABEL[event.event_type]}</Badge>
          {past && <Badge variant="outline">Pasado</Badge>}
        </div>
        {heading}
      </div>
      <div className="text-sm">
        <p className="font-semibold">{formatDateTime(event.start_at)}</p>
        {event.end_at && <p className="text-muted-foreground">Hasta {formatDateTime(event.end_at)}</p>}
        {event.instructor && <p className="text-muted-foreground">Instructor: {event.instructor.callsign}</p>}
        {event.max_participants && <p className="text-muted-foreground">Cupo: {event.max_participants} operadores</p>}
      </div>
      {event.description && <p className="text-sm whitespace-pre-line text-muted-foreground">{event.description}</p>}
      {!past && (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">¿Vas a asistir?</p>
          <RsvpButtons eventId={event.id} current={rsvp} onChanged={onRsvp} />
          <Button variant="outline" onClick={() => downloadIcsEvent(event)} className="mt-1.5">
            Añadir a mi calendario
          </Button>
        </div>
      )}
    </div>
  );
}
