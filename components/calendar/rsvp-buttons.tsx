"use client";

import { useTransition } from "react";
import { cn } from "@/lib/utils";
import { rsvpEvent } from "@/lib/actions/events";
import { toast } from "sonner";
import type { RsvpResponse } from "@/types/database";

const OPTIONS: { value: RsvpResponse; label: string; active: string }[] = [
  { value: "asiste", label: "Voy", active: "bg-emerald-400 text-background" },
  { value: "tal_vez", label: "Tal vez", active: "bg-amber-400 text-background" },
  { value: "no_asiste", label: "No voy", active: "bg-primary text-white" },
];

export function RsvpButtons({
  eventId,
  current,
  onChanged,
}: {
  eventId: string;
  current: RsvpResponse | null;
  onChanged?: (response: RsvpResponse) => void;
}) {
  const [pending, startTransition] = useTransition();

  function handleRsvp(response: RsvpResponse) {
    startTransition(async () => {
      const result = await rsvpEvent(eventId, response);
      if (result.error) {
        toast.error(result.error);
      } else {
        toast.success("Respuesta guardada.");
        onChanged?.(response);
      }
    });
  }

  return (
    <div role="group" aria-label="Tu respuesta" className="grid grid-cols-3 divide-x divide-input overflow-hidden rounded-[0.625rem] border border-input">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          disabled={pending}
          aria-pressed={current === opt.value}
          onClick={() => handleRsvp(opt.value)}
          className={cn(
            "min-h-11 px-2 text-sm font-medium text-muted-foreground transition-colors disabled:opacity-60",
            current === opt.value ? cn("font-semibold", opt.active) : "hover:bg-secondary hover:text-foreground"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
