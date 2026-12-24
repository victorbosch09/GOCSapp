import { colorNota, labelNota } from "@/lib/metrics/calcular";
import { cn } from "@/lib/utils";

const COLOR_CLASS = {
  verde: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20",
  amarillo: "bg-amber-500/15 text-amber-400 border-amber-500/20",
  rojo: "bg-red-500/15 text-red-400 border-red-500/20",
  gris: "bg-muted/40 text-muted-foreground border-transparent",
};

export function NotaBadge({
  nota,
  size = "md",
}: {
  nota: number | null;
  size?: "sm" | "md" | "lg";
}) {
  const color = colorNota(nota);
  const label = labelNota(nota);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold tabular-nums",
        COLOR_CLASS[color],
        size === "sm" && "px-1.5 py-0.5 text-xs",
        size === "md" && "px-2 py-1 text-sm",
        size === "lg" && "px-3 py-1.5 text-base"
      )}
      aria-label={`${nota ?? "Sin evaluar"} — ${label}`}
    >
      <span>{nota !== null ? nota : "—"}</span>
      <span className="text-xs font-normal">{label}</span>
    </span>
  );
}

const RING: Record<ReturnType<typeof colorNota>, string> = {
  verde: "oklch(0.55 0.13 158)",
  amarillo: "oklch(0.74 0.15 72)",
  rojo: "var(--rojo)",
  gris: "oklch(0.6 0.012 205)",
};

/** Nota general en grande. Pensado para ir sobre `sup-hueso`. */
export function NotaCircle({ nota, size = 236 }: { nota: number | null; size?: number }) {
  const r = 92;
  const circ = 2 * Math.PI * r;
  const dash = ((nota ?? 0) / 100) * circ;

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 236 236" className="size-full -rotate-90" role="img" aria-label={nota !== null ? `Nota general: ${nota} de 100` : "Nota general: en evaluación"}>
        <circle cx="118" cy="118" r={r} fill="none" stroke="var(--border)" strokeWidth="16" />
        {nota !== null && (
          <circle cx="118" cy="118" r={r} fill="none" stroke={RING[colorNota(nota)]} strokeWidth="16" strokeDasharray={`${dash} ${circ - dash}`} />
        )}
      </svg>
      <span className="font-heading absolute font-black! tabular-nums" style={{ fontSize: size * 0.44, lineHeight: 1 }} aria-hidden="true">
        {nota ?? "–"}
      </span>
    </div>
  );
}

/** Color de texto según la nota. */
export const NOTA_TEXT: Record<ReturnType<typeof colorNota>, string> = {
  verde: "text-emerald-400",
  amarillo: "text-amber-400",
  rojo: "text-destructive",
  gris: "text-muted-foreground",
};
