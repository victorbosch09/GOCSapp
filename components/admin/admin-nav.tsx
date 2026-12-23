"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

const GROUPS: { label: string; links: { href: string; label: string }[] }[] = [
  {
    label: "General",
    links: [
      { href: "/admin", label: "Resumen" },
      { href: "/admin/auditoria", label: "Auditoría" },
    ],
  },
  {
    label: "Roster",
    links: [
      { href: "/admin/soldados", label: "Soldados" },
      { href: "/admin/rangos", label: "Rangos" },
      { href: "/admin/operaciones-masivas", label: "Lote" },
    ],
  },
  {
    label: "Economía",
    links: [
      { href: "/admin/tesoreria", label: "Tesorería" },
      { href: "/admin/catalogo", label: "Catálogo" },
      { href: "/admin/movimientos", label: "Movimientos" },
      { href: "/admin/contratos", label: "Contratos" },
      { href: "/admin/nomina", label: "Nómina" },
      { href: "/admin/mercado", label: "Mercado Internacional" },
      { href: "/admin/gastos", label: "Gastos Recurrentes" },
    ],
  },
  {
    label: "Operaciones",
    links: [
      { href: "/admin/calendario", label: "Calendario" },
      { href: "/admin/asistencia", label: "Asistencia" },
      { href: "/admin/notificaciones", label: "Notificaciones" },
      { href: "/admin/armeria", label: "Armería" },
    ],
  },
  {
    label: "Entrenamiento",
    links: [
      { href: "/admin/entrenamiento", label: "Entrenamiento" },
      { href: "/admin/metricas", label: "Métricas" },
      { href: "/admin/metricas/evaluar", label: "Evaluar" },
    ],
  },
  {
    label: "Contenido",
    links: [
      { href: "/admin/blog", label: "Blog" },
      { href: "/admin/organigrama", label: "Organigrama" },
    ],
  },
];

const INSTRUCTOR_LINKS = ["/admin/entrenamiento"];

export function AdminNav({ instructorOnly = false }: { instructorOnly?: boolean }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const groups = instructorOnly
    ? GROUPS.map((g) => ({ ...g, links: g.links.filter((l) => INSTRUCTOR_LINKS.includes(l.href)) })).filter(
        (g) => g.links.length > 0
      )
    : GROUPS;

  /* icon-only: show first letter of active link */
  const activeHref = groups.flatMap((g) => g.links).find((l) =>
    l.href === "/admin" ? pathname === "/admin" : pathname.startsWith(l.href)
  )?.href;

  return (
    <nav
      className={cn(
        "shrink-0 flex flex-col gap-1 transition-[width] duration-200 overflow-hidden",
        collapsed ? "lg:w-8" : "lg:w-48",
        "overflow-x-auto lg:overflow-visible"
      )}
    >
      {/* Toggle button */}
      <div className="hidden lg:flex justify-end mb-2">
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
          className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-white/8 hover:text-foreground transition-colors"
        >
          {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
        </button>
      </div>

      {/* Full nav */}
      {!collapsed && (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
                {group.label}
              </p>
              {group.links.map((link) => {
                const active =
                  link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "shrink-0 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-2",
                      active && "bg-primary/15 text-foreground"
                    )}
                  >
                    {active && <span className="h-3.5 w-0.5 rounded-full bg-primary shrink-0" />}
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Icon-only: dots for each section when collapsed */}
      {collapsed && (
        <div className="hidden lg:flex flex-col items-center gap-3 pt-1">
          {groups.flatMap((g) => g.links).map((link) => {
            const active =
              link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                title={link.label}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold transition-colors",
                  active
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground/50 hover:bg-white/5 hover:text-foreground"
                )}
              >
                {link.label.charAt(0)}
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
