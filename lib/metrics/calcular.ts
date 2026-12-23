/**
 * Motor de cálculo de KPIs — funciones puras, sin I/O.
 * Todos los valores de entrada vienen de la base de datos (datos_crudos JSON).
 */

/** Redondea al entero más cercano, con el medio hacia arriba (0.5 → 1). */
function redondear(n: number): number {
  return Math.floor(n + 0.5);
}

/** Clamp a [0, 100]. */
function clamp(n: number): number {
  return Math.max(0, Math.min(100, n));
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Cinco intentos / cinco preguntas
// Entrada: intentos[] = array de 0|1|null, hasta 5 elementos
// Regla: suma de 1s / cantidad de no-nulos * 100. Mínimo 3 no-nulos para tener nota.
// ─────────────────────────────────────────────────────────────────────────────
export function calcCincoIntentos(intentos: (0 | 1 | null)[]): number | null {
  const validos = intentos.filter((v) => v !== null) as (0 | 1)[];
  if (validos.length < 3) return null;
  const suma = validos.reduce((acc: number, v) => acc + v, 0);
  return redondear((suma / validos.length) * 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Disciplina de tiro
// Igual que cinco intentos pero si fuego_amigo === true → nota 0 (siempre).
// ─────────────────────────────────────────────────────────────────────────────
export function calcDisciplinaTiro(
  intentos: (0 | 1 | null)[],
  fuegoAmigo: boolean
): number | null {
  if (fuegoAmigo) return 0;
  return calcCincoIntentos(intentos);
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. TRC (tiempo de reacción al contacto)
// Entrada: tiempos[] = hasta 3 valores en segundos.
// Requiere los 3 tiempos. Promedio redondeado. Nota = 100 - 20*(promedio-3), min 0.
// ─────────────────────────────────────────────────────────────────────────────
export function calcTRC(tiempos: (number | null)[]): number | null {
  const validos = tiempos.filter((t) => t !== null) as number[];
  if (validos.length < 3) return null;
  const promedio = validos.reduce((a, b) => a + b, 0) / validos.length;
  const prom = redondear(promedio);
  return clamp(100 - 20 * Math.max(0, prom - 3));
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Puntería
// Entrada: aciertos (0-10), civiles (0-10).
// Nota = (aciertos - civiles) * 10, min 0.
// ─────────────────────────────────────────────────────────────────────────────
export function calcPunteria(aciertos: number, civiles: number): number {
  return clamp((aciertos - civiles) * 10);
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Shooting Drill
// tiempo_final = tiempo_segundos + 5 * errores
// nota = tiempo_meta / tiempo_final * 100, max 100
// Si linea_tiro_violada → 0.
// ─────────────────────────────────────────────────────────────────────────────
export function calcShootingDrill(
  tiempoMeta: number,
  tiempoSegundos: number,
  errores: number,
  lineaTiroViolada: boolean
): number {
  if (lineaTiroViolada) return 0;
  const tiempoFinal = tiempoSegundos + 5 * errores;
  if (tiempoFinal <= 0) return 100;
  return clamp(redondear((tiempoMeta / tiempoFinal) * 100));
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Conocimiento técnico
// Entrada: correctas, total.
// ─────────────────────────────────────────────────────────────────────────────
export function calcConocimientoTecnico(correctas: number, total: number): number | null {
  if (total === 0) return null;
  return redondear((correctas / total) * 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Asistencia
// sesiones_asistidas / sesiones_desde_ingreso * 100.
// ─────────────────────────────────────────────────────────────────────────────
export function calcAsistencia(asistidas: number, realizadas: number): number | null {
  if (realizadas === 0) return null;
  return redondear((asistidas / realizadas) * 100);
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Nota general
// Promedio redondeado de las últimas notas de los 5 fundamentos.
// Si falta alguno → null ("En evaluación").
// ─────────────────────────────────────────────────────────────────────────────
export function calcNotaGeneral(
  fundamentos: (number | null)[]
): number | null {
  if (fundamentos.some((n) => n === null)) return null;
  const nums = fundamentos as number[];
  return redondear(nums.reduce((a, b) => a + b, 0) / nums.length);
}

// ─────────────────────────────────────────────────────────────────────────────
// Color según nota
// ─────────────────────────────────────────────────────────────────────────────
export function colorNota(nota: number | null): "rojo" | "amarillo" | "verde" | "gris" {
  if (nota === null) return "gris";
  if (nota < 60) return "rojo";
  if (nota < 80) return "amarillo";
  return "verde";
}

export function labelNota(nota: number | null): string {
  if (nota === null) return "Sin evaluar";
  if (nota < 60) return "Necesita refuerzo";
  if (nota < 80) return "Mejorando";
  return "Listo";
}

// ─────────────────────────────────────────────────────────────────────────────
// Dispatcher: calcula la nota según el método del KPI y los datos crudos
// ─────────────────────────────────────────────────────────────────────────────
export function calcularNota(
  metodo: string,
  datosCrudos: Record<string, unknown>,
  tiempoMeta?: number
): number | null {
  switch (metodo) {
    case "cinco_intentos":
    case "cinco_preguntas":
      return calcCincoIntentos(
        (datosCrudos.intentos as (0 | 1 | null)[] | undefined) ?? []
      );
    case "cinco_intentos_fuego_amigo":
      return calcDisciplinaTiro(
        (datosCrudos.intentos as (0 | 1 | null)[] | undefined) ?? [],
        !!(datosCrudos.fuego_amigo as boolean | undefined)
      );
    case "trc":
      return calcTRC((datosCrudos.tiempos as (number | null)[] | undefined) ?? []);
    case "punteria":
      return calcPunteria(
        (datosCrudos.aciertos as number | undefined) ?? 0,
        (datosCrudos.civiles as number | undefined) ?? 0
      );
    case "shooting_drill":
      return calcShootingDrill(
        (datosCrudos.tiempo_meta as number | undefined) ?? tiempoMeta ?? 60,
        (datosCrudos.tiempo_segundos as number | undefined) ?? 0,
        (datosCrudos.errores as number | undefined) ?? 0,
        !!(datosCrudos.linea_tiro_violada as boolean | undefined)
      );
    case "examen":
      return calcConocimientoTecnico(
        (datosCrudos.correctas as number | undefined) ?? 0,
        (datosCrudos.total as number | undefined) ?? 0
      );
    case "automatico":
      return calcAsistencia(
        (datosCrudos.asistidas as number | undefined) ?? 0,
        (datosCrudos.realizadas as number | undefined) ?? 0
      );
    default:
      return null;
  }
}
