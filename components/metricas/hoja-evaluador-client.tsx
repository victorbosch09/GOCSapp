"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { guardarEvaluacion, marcarAsistencia } from "@/lib/actions/metricas";
import { calcularNota, colorNota, labelNota } from "@/lib/metrics/calcular";
import { NOTA_TEXT } from "@/components/metricas/nota-badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Kpi {
  id: string;
  codigo: string;
  nombre: string;
  metodo: string;
  descripcion: string | null;
  kpi_criterios?: { orden: number; criterio: string }[];
}

interface Props {
  sesion: { id: string; numero: number; tema: string; tiempo_meta: number | null; modalidad: string | null };
  profiles: { id: string; callsign: string; squad: string | null }[];
  kpis: Kpi[];
  evals: { profile_id: string; kpi_codigo: string; datos_crudos: Record<string, unknown> | null; nota: number | null }[];
  participantes: { profile_id: string; asistio: boolean }[];
}

type Valor = 1 | 0 | null;
type Datos = Record<string, unknown>;

const MARCAS = [2, 4, 6, 8, 10];
const ORDINALES = ["1.º", "2.º", "3.º", "4.º", "5.º"];
const esCinco = (m: string) => m === "cinco_intentos" || m === "cinco_preguntas" || m === "cinco_intentos_fuego_amigo";

/** ¿Hay algo anotado? Evita guardar una hoja en blanco como si fuera una nota. */
function hayDatos(metodo: string, d: Datos): boolean {
  if (esCinco(metodo)) return !!d.fuego_amigo || ((d.intentos as Valor[] | undefined) ?? []).some((v) => v === 0 || v === 1);
  if (metodo === "trc") return ((d.tiempos as (number | null)[] | undefined) ?? []).some((t) => t != null);
  if (metodo === "punteria") return d.aciertos != null || d.civiles != null;
  if (metodo === "shooting_drill") return !!d.linea_tiro_violada || Number(d.tiempo_segundos ?? 0) > 0;
  if (metodo === "examen") return d.correctas != null;
  return false;
}

export function HojaEvaluadorClient({ sesion, profiles, kpis, evals, participantes }: Props) {
  const evaluables = kpis.filter((k) => k.codigo !== "asistencia" && k.metodo !== "automatico");
  const [selectedId, setSelectedId] = useState<string | null>(profiles[0]?.id ?? null);

  const [data, setData] = useState<Record<string, Record<string, Datos>>>(() => {
    const init: Record<string, Record<string, Datos>> = {};
    for (const e of evals) (init[e.profile_id] ??= {})[e.kpi_codigo] = e.datos_crudos ?? {};
    return init;
  });
  const [asistencia, setAsistencia] = useState<Record<string, boolean | undefined>>(() => {
    const init: Record<string, boolean> = {};
    for (const p of participantes) init[p.profile_id] = p.asistio;
    return init;
  });
  const [saved, setSaved] = useState<Set<string>>(() => new Set(evals.map((e) => `${e.profile_id}:${e.kpi_codigo}`)));
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Cuenta los cambios de cada hoja: si se toca mientras se guarda, no se marca como guardada.
  const cambios = useRef<Record<string, number>>({});

  // Cronómetro
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const reloj = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  function update(profileId: string, codigo: string, patch: Datos) {
    const key = `${profileId}:${codigo}`;
    cambios.current[key] = (cambios.current[key] ?? 0) + 1;
    setData((prev) => ({
      ...prev,
      [profileId]: { ...prev[profileId], [codigo]: { ...prev[profileId]?.[codigo], ...patch } },
    }));
    setSaved((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }

  function saveKpi(profileId: string, kpi: Kpi) {
    const key = `${profileId}:${kpi.codigo}`;
    const version = cambios.current[key] ?? 0;
    setSavingKey(key);
    startTransition(async () => {
      try {
        const result = await guardarEvaluacion({
          sesionId: sesion.id,
          profileId,
          kpiCodigo: kpi.codigo,
          datosCrudos: data[profileId]?.[kpi.codigo] ?? {},
          tiempoMeta: sesion.tiempo_meta ?? undefined,
        });
        if (result.error) {
          toast.error(result.error);
        } else {
          if ((cambios.current[key] ?? 0) === version) setSaved((prev) => new Set(prev).add(key));
          toast.success(`${kpi.nombre} guardado: ${result.nota ?? "sin nota"}`);
        }
      } catch {
        toast.error("No se pudo guardar. Revisa la conexión e inténtalo otra vez.");
      } finally {
        setSavingKey(null);
      }
    });
  }

  function marcar(profileId: string, asistio: boolean) {
    const antes = asistencia[profileId];
    if (antes === asistio) return;
    setAsistencia((prev) => ({ ...prev, [profileId]: asistio }));
    startTransition(async () => {
      const volver = (msg: string) => {
        setAsistencia((prev) => ({ ...prev, [profileId]: antes }));
        toast.error(msg);
      };
      try {
        const result = await marcarAsistencia(sesion.id, profileId, asistio);
        if (result.error) volver(result.error);
      } catch {
        volver("No se pudo marcar la asistencia. Revisa la conexión.");
      }
    });
  }

  const guardados = (id: string) => evaluables.filter((k) => saved.has(`${id}:${k.codigo}`)).length;
  const index = profiles.findIndex((p) => p.id === selectedId);
  const profile = profiles[index];
  const anterior = profiles[(index - 1 + profiles.length) % profiles.length];
  const siguiente = profiles[(index + 1) % profiles.length];

  function ir(id: string) {
    setSelectedId(id);
    window.scrollTo({ top: 0 });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Sesión y cronómetro, siempre a la vista */}
      <header className="sup-hueso sticky top-15 z-20 -mx-4 -mt-4 flex flex-wrap items-center gap-x-6 gap-y-2.5 rounded-b-3xl px-4 py-3 lg:top-3 lg:mx-0 lg:mt-0 lg:rounded-[1.25rem] lg:px-6">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-[1.75rem]! leading-none! normal-case! lg:text-[2.1rem]!">Sesión {sesion.numero}: {sesion.tema}</h1>
          {(sesion.modalidad || sesion.tiempo_meta) && (
            <p className="text-sm text-muted-foreground">
              {[sesion.modalidad, sesion.tiempo_meta ? `Meta ${sesion.tiempo_meta} s` : null].filter(Boolean).join(". ")}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span role="timer" className="font-heading w-[7.6rem] text-[3rem]! leading-none! font-black! tabular-nums lg:w-36 lg:text-[3.4rem]!">{reloj}</span>
          <Button onClick={() => setRunning((r) => !r)}>{running ? "Pausar" : "Iniciar"}</Button>
          <Button variant="outline" onClick={() => { setRunning(false); setElapsed(0); }}>A cero</Button>
        </div>
        <ol aria-label="Marcas de tiempo en minutos" className="flex w-full gap-1.5 lg:w-auto">
          {MARCAS.map((m) => {
            const ahora = elapsed >= m * 60 && elapsed < (m + 1) * 60;
            return (
              <li
                key={m}
                className={cn(
                  "flex-1 rounded-lg border border-border px-2.5 py-0.5 text-center text-sm font-semibold tabular-nums text-muted-foreground",
                  elapsed >= m * 60 && "border-transparent bg-(--fosforo) text-foreground",
                  ahora && "bg-(--rojo) text-white"
                )}
              >
                {m}&prime;
              </li>
            );
          })}
        </ol>
      </header>

      {profiles.length > 8 && (
        <p className="rounded-xl bg-amber-500/15 px-4 py-3 text-sm text-amber-400">
          Atención: hay {profiles.length} operadores. Máximo recomendado por evaluador: 8.
        </p>
      )}

      {!profile ? (
        <p className="rounded-2xl bg-card p-5 text-muted-foreground">No hay operadores aprobados para evaluar.</p>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
          {/* Operadores */}
          <nav aria-label="Operadores" className="min-w-0">
            <h2 className="section-header hidden lg:block">Operadores</h2>
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
              {profiles.map((p) => {
                const activo = p.id === profile.id;
                const falta = asistencia[p.id] === false;
                return (
                  <li key={p.id} className="shrink-0">
                    <button
                      type="button"
                      aria-current={activo ? "true" : undefined}
                      onClick={() => ir(p.id)}
                      className={cn(
                        "flex min-h-12 w-full flex-col items-start rounded-xl px-3.5 py-2 text-left lg:flex-row lg:items-center lg:justify-between lg:gap-3",
                        activo ? "bg-foreground text-background" : "bg-card hover:bg-secondary"
                      )}
                    >
                      <span className="font-semibold">{p.callsign}</span>
                      <span className={cn("text-xs tabular-nums", !activo && "text-muted-foreground")}>
                        {falta ? "Ausente" : `${guardados(p.id)} de ${evaluables.length}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[3.3rem]! leading-[0.88]! font-black! uppercase!">{profile.callsign}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {profile.squad ? `${profile.squad}. ` : ""}
                  {guardados(profile.id)} de {evaluables.length} KPIs guardados
                </p>
              </div>
              <div role="group" aria-label="Asistencia" className="flex divide-x divide-input overflow-hidden rounded-[0.625rem] border border-input">
                {[true, false].map((v) => {
                  const on = asistencia[profile.id] === v;
                  return (
                    <button
                      key={String(v)}
                      type="button"
                      aria-pressed={on}
                      disabled={pending}
                      onClick={() => marcar(profile.id, v)}
                      className={cn(
                        "min-h-11 px-5 text-[0.95rem] font-medium text-muted-foreground",
                        on && (v ? "bg-emerald-400 font-semibold text-background" : "bg-primary font-semibold text-white")
                      )}
                    >
                      {v ? "Presente" : "Ausente"}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-sm text-muted-foreground">
              En los intentos, toca para pasar de Sí a No y a no visto. Hacen falta 3 vistos para tener nota.
            </p>

            <div className="gap-4 xl:columns-2">
              {kpis.map((kpi) => {
                const key = `${profile.id}:${kpi.codigo}`;
                const automatico = kpi.codigo === "asistencia" || kpi.metodo === "automatico";
                const datos = data[profile.id]?.[kpi.codigo] ?? {};
                const lleno = hayDatos(kpi.metodo, datos);
                const nota = lleno ? calcularNota(kpi.metodo, datos, sesion.tiempo_meta ?? undefined) : null;
                const isSaved = saved.has(key);
                return (
                  <section key={key} aria-label={kpi.nombre} className="mb-4 flex break-inside-avoid flex-col gap-3.5 rounded-2xl bg-card p-4.5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-sans! text-lg leading-snug font-semibold!">{kpi.nombre}</h3>
                        {kpi.descripcion && <p className="text-sm text-muted-foreground">{kpi.descripcion}</p>}
                      </div>
                      {!automatico && (
                        <span
                          title={labelNota(nota)}
                          className={cn("font-heading text-[3rem]! leading-[0.8]! tabular-nums", NOTA_TEXT[colorNota(nota)])}
                        >
                          {nota ?? "–"}
                        </span>
                      )}
                    </div>

                    {automatico ? (
                      <p className="text-sm text-muted-foreground">Se marca con Presente o Ausente. No hay nada que llenar.</p>
                    ) : (
                      <>
                        <Campos kpi={kpi} datos={datos} onChange={(patch) => update(profile.id, kpi.codigo, patch)} />
                        <Button
                          className={cn("min-h-12! w-full", isSaved && "border-emerald-500! text-emerald-400 opacity-100!")}
                          variant={!isSaved && lleno ? "default" : "outline"}
                          disabled={pending || isSaved || !lleno}
                          onClick={() => saveKpi(profile.id, kpi)}
                        >
                          {savingKey === key ? "Guardando..." : isSaved ? "Guardado" : "Guardar"}
                        </Button>
                      </>
                    )}
                  </section>
                );
              })}
            </div>

            {profiles.length > 1 && (
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="outline" className="min-h-13! whitespace-normal" onClick={() => ir(anterior.id)}>Anterior: {anterior.callsign}</Button>
                <Button className="min-h-13! bg-foreground whitespace-normal text-background hover:bg-foreground/85" onClick={() => ir(siguiente.id)}>
                  Siguiente: {siguiente.callsign}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Campos({ kpi, datos, onChange }: { kpi: Kpi; datos: Datos; onChange: (patch: Datos) => void }) {
  if (esCinco(kpi.metodo)) {
    const guardado = (datos.intentos as Valor[] | undefined) ?? [];
    const intentos: Valor[] = Array.from({ length: 5 }, (_, i) => guardado[i] ?? null);
    const set = (i: number, v: Valor) => onChange({ intentos: intentos.map((x, j) => (j === i ? v : x)) });
    const criterios = [...(kpi.kpi_criterios ?? [])].sort((a, b) => a.orden - b.orden).slice(0, 5);
    const etiquetas = kpi.codigo === "control_fuego" ? MARCAS.map((m) => `${m} min`) : ORDINALES;
    return (
      <>
        {criterios.length > 0 ? (
          <ul className="divide-y divide-border border-y border-border">
            {criterios.map((c, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2">
                <span className="text-[0.95rem]">{c.criterio}</span>
                <div role="group" aria-label={c.criterio} className="flex shrink-0 divide-x divide-input overflow-hidden rounded-[0.625rem] border border-input">
                  {([1, 0] as const).map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={intentos[i] === v}
                      onClick={() => set(i, intentos[i] === v ? null : v)}
                      className={cn("size-13 font-semibold", intentos[i] === v ? TONO[v] : "text-muted-foreground")}
                    >
                      {v ? "Sí" : "No"}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="grid grid-cols-5 gap-2">
              {intentos.map((v, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Intento ${i + 1} (${etiquetas[i]}): ${v === 1 ? "bien" : v === 0 ? "mal" : "no visto"}`}
                  onClick={() => set(i, v === null ? 1 : v === 1 ? 0 : null)}
                  className={cn(
                    "flex min-h-16 flex-col items-center justify-center rounded-xl border",
                    v === null ? "border-input text-muted-foreground" : cn("border-transparent", TONO[v])
                  )}
                >
                  <span className="text-lg leading-tight font-semibold">{v === 1 ? "Sí" : v === 0 ? "No" : "–"}</span>
                  <span className="text-xs">{etiquetas[i]}</span>
                </button>
              ))}
          </div>
        )}
        {kpi.metodo === "cinco_intentos_fuego_amigo" && (
          <Falta on={!!datos.fuego_amigo} onClick={() => onChange({ intentos, fuego_amigo: !datos.fuego_amigo })} si="Fuego amigo marcado: nota 0" no="Marcar fuego amigo" />
        )}
      </>
    );
  }

  if (kpi.metodo === "trc") {
    const guardado = (datos.tiempos as (number | null)[] | undefined) ?? [];
    const tiempos = Array.from({ length: 3 }, (_, i) => guardado[i] ?? null);
    return (
      <div className="grid grid-cols-3 gap-2.5">
        {tiempos.map((t, i) => (
          <Segundos key={i} label={`Contacto ${i + 1}`} value={t} max={30} onChange={(v) => onChange({ tiempos: tiempos.map((x, j) => (j === i ? v : x)) })} />
        ))}
      </div>
    );
  }

  if (kpi.metodo === "punteria") {
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <Paso label="Aciertos" value={datos.aciertos} max={10} onChange={(v) => onChange({ aciertos: v })} />
        <Paso label="Civiles batidos" value={datos.civiles} max={10} onChange={(v) => onChange({ civiles: v })} />
      </div>
    );
  }

  if (kpi.metodo === "shooting_drill") {
    const t = Number(datos.tiempo_segundos ?? 0);
    return (
      <>
        <div className="grid grid-cols-2 gap-2.5">
          <Segundos label="Tiempo (s)" value={t > 0 ? t : null} onChange={(v) => onChange({ tiempo_segundos: v ?? 0 })} />
          <Paso label="Errores" value={datos.errores} max={99} onChange={(v) => onChange({ errores: v })} />
        </div>
        <Falta
          on={!!datos.linea_tiro_violada}
          onClick={() => onChange({ linea_tiro_violada: !datos.linea_tiro_violada })}
          si="Línea de tiro violada: nota 0"
          no="Marcar línea de tiro violada"
        />
      </>
    );
  }

  if (kpi.metodo === "examen") {
    const total = Number(datos.total ?? 0) || 10;
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <Paso label="Correctas" value={datos.correctas} max={total} onChange={(v) => onChange({ correctas: v, total })} />
        <Paso
          label="Total de preguntas"
          value={total}
          min={1}
          max={99}
          onChange={(v) => onChange({ total: v, ...(datos.correctas != null ? { correctas: Math.min(Number(datos.correctas), v) } : {}) })}
        />
      </div>
    );
  }

  return null;
}

const TONO = { 1: "bg-emerald-400 text-background", 0: "bg-primary text-white" } as const;

function Falta({ on, onClick, si, no }: { on: boolean; onClick: () => void; si: string; no: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn("min-h-12 rounded-[0.625rem] border px-4 text-sm font-medium", on ? "border-transparent bg-primary text-white" : "border-input text-destructive")}
    >
      {on ? si : no}
    </button>
  );
}

function Segundos({ label, value, max, onChange }: { label: string; value: number | null; max?: number; onChange: (v: number | null) => void }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      {label}
      <input
        type="number"
        inputMode="decimal"
        min={1}
        max={max}
        placeholder="s"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className="h-13 w-full rounded-[0.625rem] border border-input bg-background px-3 text-lg tabular-nums placeholder:text-muted-foreground"
      />
    </label>
  );
}

/** Contador con botones grandes. En blanco muestra "–"; el primer toque anota. */
function Paso({ label, value, min = 0, max, onChange }: { label: string; value: unknown; min?: number; max: number; onChange: (v: number) => void }) {
  const vacio = value == null;
  const n = Number(value ?? 0);
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      {label}
      <div role="group" aria-label={label} className="flex h-13 items-stretch overflow-hidden rounded-[0.625rem] border border-input">
        <button type="button" aria-label={`Restar: ${label}`} disabled={!vacio && n <= min} onClick={() => onChange(vacio ? min : Math.max(min, n - 1))} className="w-13 shrink-0 bg-secondary text-xl disabled:opacity-40">
          −
        </button>
        <output className="font-heading flex flex-1 items-center justify-center bg-background text-[1.9rem]! tabular-nums">{vacio ? "–" : n}</output>
        <button type="button" aria-label={`Sumar: ${label}`} disabled={!vacio && n >= max} onClick={() => onChange(Math.min(max, n + 1))} className="w-13 shrink-0 bg-secondary text-xl disabled:opacity-40">
          +
        </button>
      </div>
    </div>
  );
}
