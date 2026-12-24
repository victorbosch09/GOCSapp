"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";
import { AdminNav, AdminNavMobile } from "@/components/admin/admin-nav";
import { ADMIN_AUDIT, ADMIN_GROUPS, ADMIN_HOME, activeAdminHref } from "@/components/admin/admin-links";
import { SeasonalTag } from "@/components/portal/seasonal-banner";
import { PushManager } from "@/components/pwa/push-manager";
import { OPEN_PALETTE_EVENT } from "@/components/command-palette";
import {
  LayoutDashboard, User, ShoppingBag, Users, Calendar, Crosshair, BookOpen,
  LogOut, Menu, X, Search, PanelLeftClose, PanelLeftOpen, Gauge,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard",     label: "Portal",     icon: LayoutDashboard },
  { href: "/perfil",        label: "Mi Perfil",  icon: User },
  { href: "/calendario",    label: "Calendario", icon: Calendar },
  { href: "/entrenamiento", label: "Métricas",   icon: Crosshair },
  { href: "/equipo",        label: "Equipo",     icon: Users },
  { href: "/tienda",        label: "Tienda",     icon: ShoppingBag },
  { href: "/manual",        label: "Manual",     icon: BookOpen },
];

const PORTAL_TABS = [
  { href: "/dashboard",     label: "Portal",     icon: LayoutDashboard },
  { href: "/calendario",    label: "Calendario", icon: Calendar },
  { href: "/entrenamiento", label: "Métricas",   icon: Crosshair },
  { href: "/tienda",        label: "Tienda",     icon: ShoppingBag },
];

const MANDO_TABS = [
  { href: "/admin",                  label: "Resumen",    icon: Gauge },
  { href: "/admin/soldados",         label: "Soldados",   icon: Users },
  { href: "/admin/metricas/evaluar", label: "Evaluar",    icon: Crosshair },
  { href: "/admin/calendario",       label: "Calendario", icon: Calendar },
];

const INSTRUCTOR_TABS = [{ href: "/admin/entrenamiento", label: "Entrenar", icon: Crosshair }];

function openPalette() {
  window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
}

function Unread({ count, inverted }: { count: number; inverted?: boolean }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} notificaciones sin leer`}
      className={cn(
        "min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-semibold",
        inverted ? "bg-white text-background" : "bg-primary text-white"
      )}
    >
      {count > 9 ? "9+" : count}
    </span>
  );
}

function PortalSwitch({ inMando, onNavigate }: { inMando: boolean; onNavigate?: () => void }) {
  const base = "flex-1 rounded-lg py-2 text-center text-sm font-medium transition-colors";
  const on = "bg-foreground text-background font-semibold";
  const off = "text-muted-foreground hover:text-foreground";
  return (
    <div className="flex gap-1 rounded-xl bg-background p-1">
      <Link href="/dashboard" onClick={onNavigate} aria-current={!inMando ? "true" : undefined} className={cn(base, inMando ? off : on)}>
        Portal
      </Link>
      <Link href="/admin" onClick={onNavigate} aria-current={inMando ? "true" : undefined} className={cn(base, inMando ? on : off)}>
        Mando
      </Link>
    </div>
  );
}

export function SidebarShell({
  isCommandStaff,
  unreadCount = 0,
  pendingCount = 0,
  instructorOnly = false,
  fullWidth = false,
  children,
}: {
  isCommandStaff: boolean;
  unreadCount?: number;
  /** Postulaciones por aprobar (solo se usa en Mando). */
  pendingCount?: number;
  /** Instructor sin rango de mando dentro de /admin. */
  instructorOnly?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const inMando = pathname === "/admin" || pathname.startsWith("/admin/");
  const canMando = isCommandStaff || instructorOnly;
  const [menuOpen, setMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const adminActive = activeAdminHref(pathname);
  const isActive = (href: string) =>
    href.startsWith("/admin") ? adminActive === href : pathname === href || pathname.startsWith(`${href}/`);

  const tabs = !inMando ? PORTAL_TABS : instructorOnly ? INSTRUCTOR_TABS : MANDO_TABS;
  const tabActive = tabs.some((t) => isActive(t.href));
  const currentTitle = inMando
    ? ([ADMIN_HOME, ADMIN_AUDIT, ...ADMIN_GROUPS.flatMap((g) => g.links)].find((l) => l.href === adminActive)?.label ?? "Mando")
    : (NAV_ITEMS.find((n) => isActive(n.href))?.label ?? "Comando Sur");

  const utilRow =
    "flex min-h-10 w-full items-center gap-3 rounded-[0.625rem] px-3 text-[0.94rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

  return (
    <>
      {/* ── BARRA LATERAL (escritorio) ── */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col bg-card transition-[width] duration-200 lg:flex print:hidden",
          collapsed ? "w-18" : "w-60"
        )}
      >
        <div className={cn("flex shrink-0 items-center gap-3 px-5 pt-5 pb-4", collapsed && "flex-col px-0")}>
          <Link href="/" aria-label="Ir a la web del G.O.C.S." className="flex items-center gap-3">
            <Image src="/img/parche.png" alt="" width={44} height={44} className="size-11 object-contain" priority />
            {!collapsed && (
              <span className="font-heading text-[1.55rem]! leading-[0.85]! font-black! uppercase!">
                Comando
                <br />
                Sur
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
            aria-expanded={!collapsed}
            className={cn(
              "flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground",
              !collapsed && "ml-auto"
            )}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        {canMando && !collapsed && (
          <div className="px-5 pb-4">
            <PortalSwitch inMando={inMando} />
          </div>
        )}
        {canMando && collapsed && (
          <Link
            href={inMando ? "/dashboard" : "/admin"}
            className="mx-2 mb-3 rounded-lg bg-background py-2 text-center text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            {inMando ? "Portal" : "Mando"}
          </Link>
        )}

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {inMando ? (
            <AdminNav instructorOnly={instructorOnly} collapsed={collapsed} pendingCount={pendingCount} />
          ) : (
            <nav aria-label="Portal del Operador" className="flex flex-col gap-0.5">
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-10.5 items-center gap-3 rounded-[0.625rem] px-3 text-[0.94rem] transition-colors",
                      collapsed && "justify-center px-0",
                      active
                        ? "bg-primary font-semibold text-white"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    <Icon size={19} className="shrink-0" aria-hidden="true" />
                    {!collapsed && item.label}
                    {!collapsed && item.href === "/dashboard" && unreadCount > 0 && (
                      <span className="ml-auto flex">
                        <Unread count={unreadCount} inverted={active} />
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>

        <div className="shrink-0 px-3 pb-4">
          {!collapsed && <SeasonalTag />}
          <button type="button" onClick={openPalette} title="Buscar (Ctrl K)" className={cn(utilRow, collapsed && "justify-center px-0")}>
            <Search size={19} className="shrink-0" aria-hidden="true" />
            {collapsed ? <span className="sr-only">Buscar</span> : <>Buscar<span className="ml-auto text-xs">Ctrl K</span></>}
          </button>
          <div className={cn("flex items-center", collapsed && "flex-col")}>
            <form action={logout} className="flex-1">
              <button type="submit" title="Cerrar sesión" className={cn(utilRow, collapsed && "justify-center px-0")}>
                <LogOut size={19} className="shrink-0" aria-hidden="true" />
                {collapsed ? <span className="sr-only">Cerrar sesión</span> : "Cerrar sesión"}
              </button>
            </form>
            <PushManager />
          </div>
        </div>
      </aside>

      {/* ── BARRA SUPERIOR (teléfono) ── */}
      <header className="fixed inset-x-0 top-0 z-40 flex h-15 items-center gap-1 bg-card pr-2 pl-4 lg:hidden print:hidden">
        <Link href="/" aria-label="Ir a la web del G.O.C.S." className="shrink-0">
          <Image src="/img/parche.png" alt="" width={36} height={36} className="size-9 object-contain" priority />
        </Link>
        <p className="font-heading ml-2 min-w-0 flex-1 truncate text-[1.6rem]! leading-none! font-black! uppercase!">
          {menuOpen ? "Menú" : currentTitle}
        </p>
        <Unread count={unreadCount} />
        <button type="button" onClick={openPalette} aria-label="Buscar" className="flex size-11 items-center justify-center rounded-lg text-muted-foreground">
          <Search size={21} />
        </button>
        <PushManager />
      </header>

      {/* ── MENÚ COMPLETO (teléfono) ── */}
      {menuOpen && (
        <div id="menu-movil" className="fixed inset-x-0 top-15 bottom-0 z-30 overflow-y-auto bg-background px-4 pt-5 pb-28 lg:hidden print:hidden">
          <div className="flex min-h-full flex-col gap-5">
            {canMando && (
              <div className="rounded-xl bg-card">
                <PortalSwitch inMando={inMando} onNavigate={() => setMenuOpen(false)} />
              </div>
            )}
            {inMando ? (
              <AdminNavMobile instructorOnly={instructorOnly} pendingCount={pendingCount} onNavigate={() => setMenuOpen(false)} />
            ) : (
              <nav aria-label="Portal del Operador" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const active = isActive(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={cn("flex min-h-13 items-center gap-4 rounded-xl px-4 text-base", active && "bg-primary font-semibold text-white")}
                    >
                      <Icon size={21} aria-hidden="true" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
            <div className="mt-auto">
              <SeasonalTag />
              <form action={logout}>
                <button type="submit" className="flex min-h-13 w-full items-center gap-4 rounded-xl px-4 text-base text-muted-foreground">
                  <LogOut size={21} aria-hidden="true" />
                  Cerrar sesión
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── PESTAÑAS INFERIORES (teléfono) ── */}
      <nav
        aria-label="Secciones principales"
        className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-card px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden print:hidden"
      >
        <div className="grid auto-cols-fr grid-flow-col gap-1">
          {tabs.map((item) => {
            const active = !menuOpen && isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs",
                  active ? "bg-primary font-semibold text-white" : "text-muted-foreground"
                )}
              >
                <Icon size={20} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-controls="menu-movil"
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs",
              menuOpen || !tabActive ? "bg-primary font-semibold text-white" : "text-muted-foreground"
            )}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            {menuOpen ? "Cerrar" : "Más"}
          </button>
        </div>
      </nav>

      {/* ── CONTENIDO ── */}
      <main
        id="main-content"
        className={cn(
          "min-w-0 flex-1 px-4 pt-19 pb-28 transition-[margin] duration-200 lg:px-9 lg:pt-7 lg:pb-12 print:m-0 print:p-0",
          collapsed ? "lg:ml-18" : "lg:ml-60"
        )}
      >
        <div className={fullWidth ? "w-full" : "mx-auto max-w-[80rem]"}>{children}</div>
      </main>
    </>
  );
}
