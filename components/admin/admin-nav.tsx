"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_AUDIT, ADMIN_HOME, activeAdminHref, adminGroupsFor } from "@/components/admin/admin-links";

const ROW = "flex min-h-10 w-full items-center gap-3 rounded-[0.625rem] px-3 text-left text-[0.94rem] transition-colors";

function PendingDot({ count, active }: { count: number; active?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} postulaciones pendientes`}
      className={cn(
        "ml-auto min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold",
        active ? "bg-white text-background" : "bg-primary text-white"
      )}
    >
      {count}
    </span>
  );
}

/** Menú del Panel de Mando para escritorio: vive dentro de la barra lateral. */
export function AdminNav({
  instructorOnly = false,
  collapsed = false,
  pendingCount = 0,
}: {
  instructorOnly?: boolean;
  collapsed?: boolean;
  pendingCount?: number;
}) {
  const pathname = usePathname();
  const active = activeAdminHref(pathname);
  const groups = adminGroupsFor(instructorOnly);
  const activeGroup = groups.find((g) => g.links.some((l) => l.href === active))?.label ?? null;
  // `undefined` = seguir a la página; un valor = lo que abrió o cerró la persona.
  const [manual, setManual] = useState<{ path: string; group: string | null } | null>(null);
  const openGroup = manual && manual.path === pathname ? manual.group : activeGroup;

  function single(item: typeof ADMIN_HOME, count = 0) {
    const on = active === item.href;
    const Icon = item.icon;
    return (
      <Link
        href={item.href}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? item.label : undefined}
        aria-current={on ? "page" : undefined}
        className={cn(
          ROW,
          collapsed && "justify-center px-0",
          on ? "bg-primary font-semibold text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        )}
      >
        <Icon size={19} className="shrink-0" aria-hidden="true" />
        {!collapsed && item.label}
        {!collapsed && <PendingDot count={count} active={on} />}
      </Link>
    );
  }

  return (
    <nav aria-label="Panel de Mando" className="flex flex-col gap-0.5">
      {!instructorOnly && single(ADMIN_HOME, pendingCount)}
      {groups.map((g) => {
        const Icon = g.icon;
        const isActiveGroup = g.label === activeGroup;
        if (collapsed) {
          return (
            <Link
              key={g.label}
              href={g.links[0].href}
              title={g.label}
              aria-label={g.label}
              className={cn(
                ROW,
                "justify-center px-0",
                isActiveGroup ? "bg-primary text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon size={19} aria-hidden="true" />
            </Link>
          );
        }
        const open = openGroup === g.label;
        return (
          <div key={g.label}>
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setManual({ path: pathname, group: open ? null : g.label })}
              className={cn(ROW, "hover:bg-secondary hover:text-foreground", open ? "text-foreground" : "text-muted-foreground")}
            >
              <Icon size={19} className={cn("shrink-0", isActiveGroup && "text-blue-400")} aria-hidden="true" />
              {g.label}
              <ChevronDown size={16} aria-hidden="true" className={cn("ml-auto transition-transform", open && "rotate-180")} />
            </button>
            {open && (
              <ul className="mt-0.5 mb-1.5 flex flex-col gap-0.5">
                {g.links.map((l) => {
                  const on = l.href === active;
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={on ? "page" : undefined}
                        className={cn(
                          "flex min-h-8.5 items-center rounded-[0.625rem] pr-3 pl-11 text-[0.9rem] transition-colors",
                          on ? "bg-primary font-semibold text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
      {!instructorOnly && single(ADMIN_AUDIT)}
    </nav>
  );
}

/** El mismo menú para el teléfono: todo a la vista, por grupos. */
export function AdminNavMobile({
  instructorOnly = false,
  pendingCount = 0,
  onNavigate,
}: {
  instructorOnly?: boolean;
  pendingCount?: number;
  onNavigate?: () => void;
}) {
  const active = activeAdminHref(usePathname());
  const groups = adminGroupsFor(instructorOnly);
  const cell = (href: string) =>
    cn(
      "flex min-h-12.5 items-center rounded-xl px-3.5 py-1.5 text-[0.95rem] leading-tight font-medium",
      href === active ? "bg-primary text-white" : "bg-card"
    );
  return (
    <nav aria-label="Panel de Mando" className="flex flex-col gap-5">
      {!instructorOnly && (
        <div className="grid grid-cols-2 gap-2">
          <Link href={ADMIN_HOME.href} onClick={onNavigate} aria-current={active === ADMIN_HOME.href ? "page" : undefined} className={cell(ADMIN_HOME.href)}>
            {ADMIN_HOME.label}
            <PendingDot count={pendingCount} active={active === ADMIN_HOME.href} />
          </Link>
          <Link href={ADMIN_AUDIT.href} onClick={onNavigate} aria-current={active === ADMIN_AUDIT.href ? "page" : undefined} className={cell(ADMIN_AUDIT.href)}>
            {ADMIN_AUDIT.label}
          </Link>
        </div>
      )}
      {groups.map((g) => (
        <section key={g.label}>
          <h2 className="mb-2 text-[1.6rem] leading-none">{g.label}</h2>
          <div className="grid grid-cols-2 gap-2">
            {g.links.map((l) => (
              <Link key={l.href} href={l.href} onClick={onNavigate} aria-current={l.href === active ? "page" : undefined} className={cell(l.href)}>
                {l.label}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </nav>
  );
}
