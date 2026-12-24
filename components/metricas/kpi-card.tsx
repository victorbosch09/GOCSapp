import { colorNota, labelNota } from "@/lib/metrics/calcular";
import { NOTA_TEXT } from "@/components/metricas/nota-badge";
import { cn } from "@/lib/utils";

const BAR: Record<ReturnType<typeof colorNota>, string> = {
  verde: "bg-emerald-400",
  amarillo: "bg-amber-400",
  rojo: "bg-destructive",
  gris: "bg-transparent",
};

/** Tarjeta de un KPI: nota, barra, evolución por sesión y texto de ayuda. */
export function KpiCard({
  nombre,
  nota,
  delta = null,
  texto,
  historial = [],
}: {
  nombre: string;
  nota: number | null;
  delta?: number | null;
  texto?: string | null;
  historial?: { nota: number; numero: number }[];
}) {
  const color = colorNota(nota);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4.5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-sans! text-base leading-snug font-semibold!">{nombre}</h3>
        <span className={cn("font-heading text-[2.6rem]! leading-[0.8]! tabular-nums", NOTA_TEXT[color])}>{nota ?? "–"}</span>
      </div>
      <div className="progress-tactical">
        <div className={cn("h-full rounded-full", BAR[color])} style={{ width: `${nota ?? 0}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
        <span className={NOTA_TEXT[color]}>{labelNota(nota)}</span>
        {delta !== null && <span className="text-muted-foreground">{delta > 0 ? `+${delta}` : delta} desde la anterior</span>}
      </div>
      {historial.length > 1 && (
        <div className="flex h-7 items-end gap-1" role="img" aria-label={`Evolución: ${historial.map((h) => `sesión ${h.numero}, ${h.nota}`).join("; ")}`}>
          {historial.map((h, i) => (
            <span
              key={i}
              title={`Sesión ${h.numero}: ${h.nota}`}
              className={cn("max-w-4 flex-1 rounded-sm", BAR[colorNota(h.nota)])}
              style={{ height: `${Math.max(12, h.nota)}%` }}
            />
          ))}
        </div>
      )}
      {texto && <p className="text-sm text-muted-foreground">{texto}</p>}
    </div>
  );
}
