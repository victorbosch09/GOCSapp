import type { LucideIcon } from "lucide-react";
import { Users, Crosshair, RadioTower, Banknote, MessageSquareText, Gauge, ScrollText } from "lucide-react";

export type AdminLink = { href: string; label: string };
export type AdminGroup = { label: string; icon: LucideIcon; links: AdminLink[] };

/** Páginas sueltas: van solas, sin grupo. */
export const ADMIN_HOME: AdminLink & { icon: LucideIcon } = { href: "/admin", label: "Resumen", icon: Gauge };
export const ADMIN_AUDIT: AdminLink & { icon: LucideIcon } = { href: "/admin/auditoria", label: "Auditoría", icon: ScrollText };

/** Las mismas rutas de siempre, agrupadas por lo que se va a hacer. */
export const ADMIN_GROUPS: AdminGroup[] = [
  {
    label: "Personal",
    icon: Users,
    links: [
      { href: "/admin/soldados", label: "Soldados" },
      { href: "/admin/rangos", label: "Rangos" },
      { href: "/admin/organigrama", label: "Organigrama" },
      { href: "/admin/recompensas", label: "Recompensas" },
      { href: "/admin/sanciones", label: "Sanciones" },
      { href: "/admin/operaciones-masivas", label: "Lote" },
    ],
  },
  {
    label: "Entrenamiento",
    icon: Crosshair,
    links: [
      { href: "/admin/metricas", label: "Métricas" },
      { href: "/admin/metricas/evaluar", label: "Evaluar" },
      { href: "/admin/entrenamiento", label: "Entrenamiento" },
    ],
  },
  {
    label: "Operaciones",
    icon: RadioTower,
    links: [
      { href: "/admin/calendario", label: "Calendario" },
      { href: "/admin/asistencia", label: "Asistencia" },
      { href: "/admin/contratos", label: "Contratos" },
      { href: "/admin/armeria", label: "Armería" },
    ],
  },
  {
    label: "Economía",
    icon: Banknote,
    links: [
      { href: "/admin/tesoreria", label: "Tesorería" },
      { href: "/admin/nomina", label: "Nómina" },
      { href: "/admin/movimientos", label: "Movimientos" },
      { href: "/admin/gastos", label: "Gastos Recurrentes" },
      { href: "/admin/catalogo", label: "Catálogo" },
      { href: "/admin/mercado", label: "Mercado Internacional" },
    ],
  },
  {
    label: "Contenido",
    icon: MessageSquareText,
    links: [
      { href: "/admin/notificaciones", label: "Notificaciones" },
      { href: "/admin/blog", label: "Blog" },
    ],
  },
];

/** Lo único que ve un instructor que no es mando. */
const INSTRUCTOR_LINKS = ["/admin/entrenamiento"];

export function adminGroupsFor(instructorOnly: boolean): AdminGroup[] {
  if (!instructorOnly) return ADMIN_GROUPS;
  return ADMIN_GROUPS.map((g) => ({ ...g, links: g.links.filter((l) => INSTRUCTOR_LINKS.includes(l.href)) })).filter(
    (g) => g.links.length > 0
  );
}

/** La ruta más específica gana: en /admin/metricas/evaluar solo se marca Evaluar. */
export function activeAdminHref(pathname: string): string | null {
  const all = [ADMIN_HOME, ADMIN_AUDIT, ...ADMIN_GROUPS.flatMap((g) => g.links)];
  let best: string | null = null;
  for (const { href } of all) {
    const match = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
    if (match && (!best || href.length > best.length)) best = href;
  }
  return best;
}
