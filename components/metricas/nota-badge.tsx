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
        "inline-flex items-center gap-1.5 rounded border font-mono font-semibold",
        COLOR_CLASS[color],
        size === "sm" && "px-1.5 py-0.5 text-xs",
        size === "md" && "px-2 py-1 text-sm",
        size === "lg" && "px-3 py-1.5 text-base"
      )}
      aria-label={`${nota ?? "Sin evaluar"} — ${label}`}
    >
      <span>{nota !== null ? nota : "—"}</span>
      <span className="text-[10px] font-normal opacity-70">{label}</span>
    </span>
  );
}

export function NotaCircle({ nota }: { nota: number | null }) {
  const color = colorNota(nota);
  const pct = nota ?? 0;
  const r = 20;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;

  const strokeColor =
    color === "verde" ? "#34d399" : color === "amarillo" ? "#fbbf24" : color === "rojo" ? "#f87171" : "#6b7280";

  return (
    <div className="relative inline-flex items-center justify-center w-14 h-14">
      <svg width="56" height="56" className="-rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="none" stroke="currentColor" strokeWidth="4" className="text-muted/20" />
        {nota !== null && (
          <circle
            cx="28"
            cy="28"
            r={r}
            fill="none"
            stroke={strokeColor}
            strokeWidth="4"
            strokeDasharray={`${dash} ${circ - dash}`}
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className="absolute text-xs font-mono font-bold" style={{ color: strokeColor }}>
        {nota !== null ? nota : "—"}
      </span>
    </div>
  );
}
