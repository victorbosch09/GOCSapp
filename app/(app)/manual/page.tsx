import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";

export const metadata: Metadata = { title: "Manual del Operador V2 — G.O.C.S." };


const MODULES = [
  {
    cat: "Módulos de Instrucción",
    items: [
      "Mod 1 — Controles Básicos y Organización",
      "Mod 2 — Saltos, Repliegues y CQB Básico",
      "Mod 3 — CQB Avanzado",
      "Mod 4 — Aerotransportada",
      "Mod 5 — Movimientos de Equipo y Coordinación",
      "Mod 6 — Convoy y Maniobras Motorizadas",
      "Mod 7 — Movimientos MOUT",
      "Mod 8 — Asalto y Defensa",
      "Mod 9 — Interacción Civil y VIP",
      "Mod 10 — Reconocimiento e Inteligencia",
      "Mod 11 — Comunicaciones Avanzadas",
    ],
  },
  {
    cat: "Cursos Especializados",
    items: [
      "Curso Rol Especializado",
      "Primeros Auxilios",
      "Ametrallador",
      "Granadero",
      "Rappel",
      "Experto en Shooting Drill",
      "Francotirador",
      "Operador de Drones",
      "Conductor Táctico",
    ],
  },
  {
    cat: "Cursos de Liderazgo",
    items: [
      "Curso Líder de Equipo",
      "Curso Líder de Escuadra",
    ],
  },
  {
    cat: "Cursos de Especialista (Avanzado)",
    items: [
      "JTAC",
      "Navegación y Tiro de Precisión",
      "MOUT Avanzado",
      "Inteligencia Táctica y ROE",
      "Logística y COMSEC",
    ],
  },
];

const SPECIALTIES = [
  { id: "ASLT", label: "Asalto", color: "bg-red-500/20 text-red-400 border-red-500/30" },
  { id: "SNPR", label: "Francotirador", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  { id: "MED", label: "Sanitario", color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" },
  { id: "ENG", label: "Ingeniero", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
  { id: "RCN", label: "Reconocimiento", color: "bg-purple-500/20 text-purple-400 border-purple-500/30" },
  { id: "CMD", label: "Mando", color: "bg-orange-500/20 text-orange-400 border-orange-500/30" },
];

const CONTRACTS = [
  { risk: "Bajo", bonus: "200–400", desc: "Operaciones de rutina, patrullaje, escolta." },
  { risk: "Medio", bonus: "500–800", desc: "Infiltración, reconocimiento en zona hostil." },
  { risk: "Alto", bonus: "900–1.400", desc: "Asalto directo, extracción de VIP, demoliciones." },
  { risk: "Crítico", bonus: "1.500–3.000", desc: "Operaciones de alto secreto, alta probabilidad de bajas." },
];

const CONDUCT = [
  "Respeto absoluto a la cadena de mando dentro de operaciones.",
  "Prohibido el fuego amigo intencional o el teamkill reiterado.",
  "Comunicaciones claras y concisas; no usar lenguaje ofensivo.",
  "Asistencia mínima del 60% mensual para mantener el rango activo.",
  "Notificar ausencias con 48 h de anticipación al superior directo.",
  "No revelar información de operaciones a personal externo a G.O.C.S.",
  "Todo activo adquirido en la tienda es de uso exclusivo en operaciones.",
  "El mando puede aplicar sanciones por conducta indebida previo proceso.",
];

const ECONOMY = [
  { title: "Sueldo base", detail: "Cobrado automáticamente al inicio de cada semana operativa según rango activo." },
  { title: "Bonos por operación", detail: "El mando los asigna tras cada misión según desempeño individual y resultado." },
  { title: "Contratos", detail: "Generan créditos adicionales al completar el objetivo marcado en el contrato." },
  { title: "Tienda", detail: "Armamento y vehículos disponibles para compra. Reventa al 50% del precio original." },
  { title: "Sanciones económicas", detail: "Infracciones graves pueden resultar en descuentos directos al balance." },
  { title: "Racha diaria", detail: "+50 cr al ingresar al portal. Rachas de 7 días: +200 cr. 30 días: +500 cr." },
];

export default function ManualPage() {
  return (
    <div className="flex flex-col gap-10 pb-16">

      <PageHeader
        title="Manual del Operador"
        description="Versión 2.0, revisión 2026. G.O.C.S., Grupo de Operaciones y Combate Simulado. Documento interno."
      />

      <nav aria-label="Índice" className="flex flex-wrap gap-2">
        {[
          ["modulos", "Módulos"],
          ["especialidades", "Especialidades"],
          ["contratos", "Contratos"],
          ["economia", "Economía"],
          ["conducta", "Código de conducta"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="flex min-h-10 items-center rounded-full bg-card px-4 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground">
            {label}
          </a>
        ))}
      </nav>

      {/* Modules */}
      <section id="modulos" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="section-header">Módulos de Entrenamiento</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {MODULES.map((m) => (
            <div key={m.cat} className="card-tactical p-5 flex flex-col gap-3">
              <p className="font-semibold">{m.cat}</p>
              <ul className="flex flex-col gap-1.5">
                {m.items.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Specialties */}
      <section id="especialidades" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="section-header">Especialidades</h2>
        <div className="flex flex-wrap gap-2">
          {SPECIALTIES.map((s) => (
            <span
              key={s.id}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-semibold ${s.color}`}
            >
              <span className="font-heading text-xs opacity-70">{s.id}</span>
              {s.label}
            </span>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Las especialidades se asignan tras completar los módulos requeridos y aprobación del mando.
          Cada operador puede tener hasta 2 especialidades activas.
        </p>
      </section>

      {/* Contracts */}
      <section id="contratos" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="section-header">Contratos y Niveles de Riesgo</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {CONTRACTS.map((c) => (
            <div key={c.risk} className="card-tactical p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold">
                  Riesgo {c.risk}
                </span>
                <span className="font-heading text-base">{c.bonus} cr</span>
              </div>
              <p className="text-sm text-muted-foreground">{c.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Economy */}
      <section id="economia" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="section-header">Sistema Económico</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ECONOMY.map((e) => (
            <div key={e.title} className="card-tactical p-5 flex flex-col gap-1.5">
              <p className="text-sm font-semibold text-foreground">{e.title}</p>
              <p className="text-sm text-muted-foreground">{e.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Code of Conduct */}
      <section id="conducta" className="flex scroll-mt-20 flex-col gap-4">
        <h2 className="section-header">Código de Conducta</h2>
        <div className="card-tactical p-5 flex flex-col gap-0">
          {CONDUCT.map((rule, i) => (
            <div key={i} className={`flex items-start gap-3 py-3 ${i < CONDUCT.length - 1 ? "border-b border-border/50" : ""}`}>
              <span className="font-heading mt-0.5 shrink-0 text-xs font-bold text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="text-sm text-foreground/90">{rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer note */}
      <div className="rounded-lg border border-border/50 bg-muted/20 px-5 py-4 text-xs text-muted-foreground">
        Este manual es de uso interno exclusivo para miembros de G.O.C.S. Su contenido puede ser actualizado
        por el alto mando sin previo aviso. Consulta a tu superior directo ante cualquier duda operacional.
      </div>

    </div>
  );
}
