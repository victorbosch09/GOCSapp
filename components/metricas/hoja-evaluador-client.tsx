"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { guardarEvaluacion, marcarAsistencia } from "@/lib/actions/metricas";
import { calcularNota } from "@/lib/metrics/calcular";
import { NotaBadge } from "@/components/metricas/nota-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Check, X, Minus, Clock } from "lucide-react";

interface Props {
  sesion: { id: string; numero: number; tema: string; tiempo_meta: number | null; modalidad: string | null };
  profiles: { id: string; callsign: string; squad: string | null }[];
  kpis: { id: string; codigo: string; nombre: string; metodo: string; descripcion: string | null; kpi_criterios?: { orden: number; criterio: string }[] }[];
  evals: { profile_id: string; kpi_codigo: string; datos_crudos: Record<string, unknown>; nota: number | null }[];
}

type Valor = 1 | 0 | null;

function IntentoBotones({ valor, onChange }: { valor: Valor; onChange: (v: Valor) => void }) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onChange(valor === 1 ? null : 1)}
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold border-2 transition-colors",
          valor === 1
            ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
            : "border-border/60 text-muted-foreground hover:border-emerald-500/50"
        )}
        aria-label="Bien"
      >
        <Check className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={() => onChange(valor === 0 ? null : 0)}
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold border-2 transition-colors",
          valor === 0
            ? "bg-red-500/20 border-red-500 text-red-400"
            : "border-border/60 text-muted-foreground hover:border-red-500/50"
        )}
        aria-label="Mal"
      >
        <X className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={() => onChange(null)}
        className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center border-2 transition-colors",
          valor === null
            ? "bg-muted/40 border-muted text-muted-foreground"
            : "border-border/60 text-muted-foreground/50 hover:border-muted"
        )}
        aria-label="No visto"
      >
        <Minus className="w-4 h-4" />
      </button>
    </div>
  );
}

export function HojaEvaluadorClient({ sesion, profiles, kpis, evals }: Props) {
  const [selectedProfile, setSelectedProfile] = useState<string | null>(null);
  const [data, setData] = useState<Record<string, Record<string, unknown>>>(() => {
    const init: Record<string, Record<string, unknown>> = {};
    for (const e of evals) {
      if (!init[e.profile_id]) init[e.profile_id] = {};
      init[e.profile_id][e.kpi_codigo] = e.datos_crudos;
    }
    return init;
  });
  const [asistencia, setAsistencia] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const e of evals) {
      if (e.kpi_codigo === "asistencia") init[e.profile_id] = true;
    }
    return init;
  });
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  // Cronómetro
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");
  const MARKS = [2, 4, 6, 8, 10].map((m) => m * 60);

  function getProfileData(profileId: string, kpiCodigo: string): Record<string, unknown> {
    return (data[profileId]?.[kpiCodigo] as Record<string, unknown>) ?? {};
  }

  function setProfileKpiData(profileId: string, kpiCodigo: string, kpiData: Record<string, unknown>) {
    setData((prev) => ({
      ...prev,
      [profileId]: { ...(prev[profileId] ?? {}), [kpiCodigo]: kpiData },
    }));
    setSaved((prev) => { const n = new Set(prev); n.delete(`${profileId}:${kpiCodigo}`); return n; });
  }

  function getIntentos(profileId: string, kpiCodigo: string, count = 5): (1 | 0 | null)[] {
    const d = getProfileData(profileId, kpiCodigo);
    const arr = (d.intentos as (1 | 0 | null)[] | undefined) ?? [];
    while (arr.length < count) arr.push(null);
    return arr.slice(0, count) as (1 | 0 | null)[];
  }

  function saveKpi(profileId: string, kpi: Props["kpis"][0]) {
    const kpiData = getProfileData(profileId, kpi.codigo);
    startTransition(async () => {
      const result = await guardarEvaluacion({
        sesionId: sesion.id,
        profileId,
        kpiCodigo: kpi.codigo,
        datosCrudos: kpiData,
        tiempoMeta: sesion.tiempo_meta ?? undefined,
      });
      if (result.error) {
        toast.error(result.error);
      } else {
        setSaved((prev) => new Set(prev).add(`${profileId}:${kpi.codigo}`));
        toast.success(`${kpi.nombre} guardado — ${result.nota ?? "Sin nota"}`);
      }
    });
  }

  function toggleAsistencia(profileId: string) {
    const val = !asistencia[profileId];
    setAsistencia((prev) => ({ ...prev, [profileId]: val }));
    startTransition(async () => {
      await marcarAsistencia(sesion.id, profileId, val);
    });
  }

  if (!selectedProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-heading text-xl">Sesión {sesion.numero}</h1>
            <p className="text-sm text-muted-foreground">{sesion.tema}</p>
          </div>
          <div className="text-center">
            <div className="font-mono text-2xl">{mins}:{secs}</div>
            <div className="flex gap-2 mt-1">
              <Button size="sm" variant="outline" onClick={() => setRunning((r) => !r)}>
                {running ? "Pausar" : "Iniciar"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setRunning(false); setElapsed(0); }}>Reset</Button>
            </div>
          </div>
        </div>

        {profiles.length > 8 && (
          <p className="text-xs text-amber-400 bg-amber-500/10 rounded px-3 py-2">
            Atención: hay {profiles.length} operadores. Máximo recomendado por evaluador: 8.
          </p>
        )}

        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Selecciona operador</h2>
          {profiles.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedProfile(p.id)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-border/60 hover:border-primary/50 hover:bg-muted/20 transition-colors text-left"
            >
              <div>
                <span className="font-medium">{p.callsign}</span>
                {p.squad && <span className="ml-2 text-xs text-muted-foreground">{p.squad}</span>}
              </div>
              <div className="flex items-center gap-2">
                {asistencia[p.id] ? (
                  <span className="text-xs text-emerald-400">Asistencia OK</span>
                ) : (
                  <span className="text-xs text-muted-foreground">Sin marcar</span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const profile = profiles.find((p) => p.id === selectedProfile)!;

  return (
    <div className="max-w-lg mx-auto px-4 py-4 space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setSelectedProfile(null)}>← Volver</Button>
        <div className="flex-1">
          <h1 className="font-heading text-lg">{profile.callsign}</h1>
          <p className="text-xs text-muted-foreground">Sesión {sesion.numero} · {sesion.tema}</p>
        </div>
        <div className="font-mono text-sm text-muted-foreground">{mins}:{secs}</div>
      </div>

      {/* Asistencia */}
      <div className="rounded-xl border border-border/60 p-4 flex items-center justify-between">
        <span className="font-medium text-sm">Asistencia</span>
        <button
          onClick={() => toggleAsistencia(selectedProfile)}
          className={cn(
            "w-16 h-10 rounded-xl border-2 font-bold text-sm transition-colors",
            asistencia[selectedProfile]
              ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
              : "border-border/60 text-muted-foreground"
          )}
        >
          {asistencia[selectedProfile] ? "OK" : "—"}
        </button>
      </div>

      {/* KPIs */}
      {kpis.filter((k) => k.codigo !== "asistencia").map((kpi) => {
        const isSaved = saved.has(`${selectedProfile}:${kpi.codigo}`);
        const kpiData = getProfileData(selectedProfile, kpi.codigo);
        const nota = calcularNota(kpi.metodo, kpiData, sesion.tiempo_meta ?? undefined);

        return (
          <div key={kpi.codigo} className="rounded-xl border border-border/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-sm">{kpi.nombre}</span>
                {kpi.descripcion && <p className="text-xs text-muted-foreground mt-0.5">{kpi.descripcion}</p>}
              </div>
              <div className="flex items-center gap-2">
                <NotaBadge nota={nota} size="sm" />
                {isSaved && <Check className="w-4 h-4 text-emerald-400" />}
              </div>
            </div>

            {/* Five attempts / questions */}
            {(kpi.metodo === "cinco_intentos" || kpi.metodo === "cinco_preguntas" || kpi.metodo === "cinco_intentos_fuego_amigo") && (
              <div className="space-y-2">
                {kpi.kpi_criterios && kpi.kpi_criterios.length > 0 ? (
                  kpi.kpi_criterios.sort((a, b) => a.orden - b.orden).map((c, idx) => {
                    const intentos = getIntentos(selectedProfile, kpi.codigo);
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground flex-1">{c.criterio}</span>
                        <IntentoBotones
                          valor={intentos[idx] ?? null}
                          onChange={(v) => {
                            const arr = [...intentos];
                            arr[idx] = v;
                            setProfileKpiData(selectedProfile, kpi.codigo, {
                              ...kpiData,
                              intentos: arr,
                              ...(kpi.metodo === "cinco_intentos_fuego_amigo" ? { fuego_amigo: kpiData.fuego_amigo ?? false } : {}),
                            });
                          }}
                        />
                      </div>
                    );
                  })
                ) : (
                  Array.from({ length: 5 }, (_, idx) => {
                    const intentos = getIntentos(selectedProfile, kpi.codigo);
                    return (
                      <div key={idx} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground">Intento {idx + 1}</span>
                        <IntentoBotones
                          valor={intentos[idx] ?? null}
                          onChange={(v) => {
                            const arr = [...intentos];
                            arr[idx] = v;
                            setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, intentos: arr });
                          }}
                        />
                      </div>
                    );
                  })
                )}
                {kpi.metodo === "cinco_intentos_fuego_amigo" && (
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-xs text-red-400 flex-1">Fuego amigo</span>
                    <button
                      onClick={() => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, fuego_amigo: !(kpiData.fuego_amigo as boolean) })}
                      className={cn(
                        "w-12 h-10 rounded-xl border-2 font-bold text-xs transition-colors",
                        kpiData.fuego_amigo
                          ? "bg-red-500/20 border-red-500 text-red-400"
                          : "border-border/60 text-muted-foreground"
                      )}
                    >
                      {kpiData.fuego_amigo ? "SI" : "NO"}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TRC */}
            {kpi.metodo === "trc" && (
              <div className="space-y-2">
                {[0, 1, 2].map((idx) => {
                  const tiempos = ((kpiData.tiempos as (number | null)[] | undefined) ?? [null, null, null]);
                  return (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground flex-1">Contacto {idx + 1} (s)</span>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={tiempos[idx] ?? ""}
                        onChange={(e) => {
                          const arr = [...(tiempos as (number | null)[])];
                          arr[idx] = e.target.value ? Number(e.target.value) : null;
                          setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, tiempos: arr });
                        }}
                        className="w-20 bg-muted/20 border border-border/60 rounded-lg px-2 py-2 text-sm text-center font-mono"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {/* Puntería */}
            {kpi.metodo === "punteria" && (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground flex-1">Aciertos (0–10)</span>
                  <input
                    type="number" min="0" max="10"
                    value={(kpiData.aciertos as number | undefined) ?? ""}
                    onChange={(e) => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, aciertos: e.target.value ? Number(e.target.value) : 0 })}
                    className="w-20 bg-muted/20 border border-border/60 rounded-lg px-2 py-2 text-sm text-center font-mono"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground flex-1">Civiles batidos</span>
                  <input
                    type="number" min="0" max="10"
                    value={(kpiData.civiles as number | undefined) ?? ""}
                    onChange={(e) => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, civiles: e.target.value ? Number(e.target.value) : 0 })}
                    className="w-20 bg-muted/20 border border-border/60 rounded-lg px-2 py-2 text-sm text-center font-mono"
                  />
                </div>
              </div>
            )}

            {/* Shooting Drill */}
            {kpi.metodo === "shooting_drill" && (
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground flex-1">Tiempo (s)</span>
                  <input
                    type="number" min="1"
                    value={(kpiData.tiempo_segundos as number | undefined) ?? ""}
                    onChange={(e) => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, tiempo_segundos: e.target.value ? Number(e.target.value) : 0 })}
                    className="w-20 bg-muted/20 border border-border/60 rounded-lg px-2 py-2 text-sm text-center font-mono"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground flex-1">Errores</span>
                  <input
                    type="number" min="0"
                    value={(kpiData.errores as number | undefined) ?? ""}
                    onChange={(e) => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, errores: e.target.value ? Number(e.target.value) : 0 })}
                    className="w-20 bg-muted/20 border border-border/60 rounded-lg px-2 py-2 text-sm text-center font-mono"
                  />
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <span className="text-xs text-red-400 flex-1">Línea de tiro violada</span>
                  <button
                    onClick={() => setProfileKpiData(selectedProfile, kpi.codigo, { ...kpiData, linea_tiro_violada: !(kpiData.linea_tiro_violada as boolean) })}
                    className={cn(
                      "w-12 h-10 rounded-xl border-2 font-bold text-xs transition-colors",
                      kpiData.linea_tiro_violada ? "bg-red-500/20 border-red-500 text-red-400" : "border-border/60 text-muted-foreground"
                    )}
                  >
                    {kpiData.linea_tiro_violada ? "SI" : "NO"}
                  </button>
                </div>
              </div>
            )}

            {/* Control bajo fuego — grid + cronómetro */}
            {kpi.metodo === "cinco_intentos" && kpi.codigo === "control_fuego" && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Cronómetro activo: {mins}:{secs}</p>
                <div className="flex gap-1 text-xs text-muted-foreground mb-2">
                  {MARKS.map((m) => (
                    <span key={m} className={cn("flex-1 text-center", elapsed >= m && elapsed < m + 60 ? "text-amber-400 font-bold" : "")}>
                      {m / 60}'
                    </span>
                  ))}
                </div>
              </div>
            )}

            <Button
              size="sm"
              className="w-full"
              variant={isSaved ? "outline" : "default"}
              disabled={pending}
              onClick={() => saveKpi(selectedProfile, kpi)}
            >
              {isSaved ? "Guardado" : pending ? "Guardando..." : "Guardar"}
            </Button>
          </div>
        );
      })}
    </div>
  );
}
