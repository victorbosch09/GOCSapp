import { cn } from "@/lib/utils";

export type Stat = { label: React.ReactNode; value: React.ReactNode };

/** Cifras principales en bloques de color (fósforo, hueso, rojo, penumbra). */
export function StatGrid({ stats, className }: { stats: Stat[]; className?: string }) {
  return (
    <div
      className={cn(
        "stat-grid grid grid-cols-2 gap-2.5 lg:gap-3.5",
        stats.length === 3 && "lg:grid-cols-3 max-lg:[&>*:last-child]:col-span-2",
        stats.length === 4 && "lg:grid-cols-4",
        stats.length === 6 && "sm:grid-cols-3 xl:grid-cols-6",
        className
      )}
    >
      {stats.map((s, i) => (
        <div key={i} className="stat-tile">
          <p className="stat-tile-value tabular-nums">{s.value}</p>
          <p className="stat-tile-label">{s.label}</p>
        </div>
      ))}
    </div>
  );
}
