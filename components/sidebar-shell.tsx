"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/lib/actions/auth";
import { GocsWordmark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, User, ShoppingBag, Users, Calendar,
  GraduationCap, Shield, LogOut, Menu, X,
  PanelLeftClose, PanelLeftOpen,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard",     label: "Portal",     icon: LayoutDashboard },
  { href: "/perfil",        label: "Mi Perfil",  icon: User },
  { href: "/tienda",        label: "Tienda",     icon: ShoppingBag },
  { href: "/equipo",        label: "Equipo",     icon: Users },
  { href: "/calendario",    label: "Calendario", icon: Calendar },
  { href: "/entrenamiento", label: "Métricas",   icon: GraduationCap },
];

const BOTTOM_TABS = [
  { href: "/dashboard",     label: "Portal",   icon: LayoutDashboard },
  { href: "/equipo",        label: "Equipo",   icon: Users },
  { href: "/entrenamiento", label: "Métricas", icon: GraduationCap },
  { href: "/tienda",        label: "Tienda",   icon: ShoppingBag },
  { href: "/perfil",        label: "Perfil",   icon: User },
];

export function SidebarShell({
  isCommandStaff,
  unreadCount = 0,
  children,
}: {
  isCommandStaff: boolean;
  unreadCount?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try { setCollapsed(localStorage.getItem("sb-collapsed") === "1"); } catch {}
  }, []);

  function toggle() {
    setCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem("sb-collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  }

  const allItems = isCommandStaff
    ? [...NAV_ITEMS, { href: "/admin", label: "Mando", icon: Shield }]
    : NAV_ITEMS;

  const bottomItems = isCommandStaff
    ? [...BOTTOM_TABS, { href: "/admin", label: "Mando", icon: Shield }]
    : BOTTOM_TABS;

  function isActive(href: string) {
    if (href === "/admin") return pathname.startsWith("/admin");
    return pathname.startsWith(href);
  }

  const sideW = collapsed ? "w-14" : "w-56";
  const mainML = collapsed ? "lg:ml-14" : "lg:ml-56";

  return (
    <>
      {/* ── DESKTOP SIDEBAR ── */}
      <aside
        className={cn(
          "hidden lg:flex flex-col fixed inset-y-0 left-0 bg-gocs-carbon border-r z-40 print:hidden transition-[width] duration-200 overflow-hidden",
          sideW
        )}
        style={{ borderRightColor: "oklch(0.42 0.14 155 / 20%)" }}
      >
        {/* Logo row + toggle */}
        <div
          className="flex items-center h-16 px-3 border-b shrink-0"
          style={{ borderBottomColor: "oklch(0.42 0.14 155 / 20%)" }}
        >
          {!collapsed && <GocsWordmark />}
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-white/8 hover:text-foreground transition-colors shrink-0",
              collapsed ? "mx-auto" : "ml-auto"
            )}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {/* Holiday banner */}
        {!collapsed && (
          <div
            className="mx-3 mt-3 mb-1 rounded-lg px-3 py-2 text-center"
            style={{
              background: "linear-gradient(135deg, oklch(0.18 0.04 160), oklch(0.16 0.03 25 / 40%))",
              border: "1px solid oklch(0.42 0.14 155 / 25%)",
            }}
          >
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "oklch(0.78 0.18 85)" }}>
              🎄 Navidad 2026 🎄
            </p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2 flex flex-col gap-0.5">
          {allItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors",
                  collapsed ? "justify-center" : "gap-3",
                  active ? "bg-primary/20 text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                )}
              >
                <Icon size={18} className={cn("shrink-0", active ? "text-primary" : "text-muted-foreground/70")} />
                {!collapsed && (
                  <>
                    <span>{item.label}</span>
                    {item.href === "/dashboard" && unreadCount > 0 && (
                      <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                        {unreadCount > 9 ? "9+" : unreadCount}
                      </span>
                    )}
                    {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                  </>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-white/6 p-2">
          <form action={logout}>
            <button
              type="submit"
              title={collapsed ? "Cerrar sesión" : undefined}
              className={cn(
                "flex w-full items-center rounded-lg px-2.5 py-2.5 text-sm font-medium text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors",
                collapsed ? "justify-center" : "gap-3"
              )}
            >
              <LogOut size={16} className="shrink-0 text-muted-foreground/70" />
              {!collapsed && <span>Cerrar sesión</span>}
            </button>
          </form>
        </div>
      </aside>

      {/* ── MOBILE TOP BAR ── */}
      <header
        className="lg:hidden fixed top-0 inset-x-0 z-40 flex items-center justify-between h-14 px-4 bg-gocs-carbon/95 backdrop-blur border-b print:hidden"
        style={{ borderBottomColor: "oklch(0.42 0.14 155 / 25%)" }}
      >
        <div className="flex items-center gap-2">
          <GocsWordmark />
          <span className="text-sm opacity-60 select-none">🎄</span>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 top-14 z-30 bg-gocs-carbon/98 overflow-y-auto print:hidden">
          <div className="mx-4 mt-4 mb-2 rounded-xl px-4 py-3 text-center" style={{ background: "linear-gradient(135deg, oklch(0.18 0.04 160), oklch(0.16 0.03 25 / 40%))", border: "1px solid oklch(0.42 0.14 155 / 30%)" }}>
            <p className="text-xs font-bold uppercase tracking-widest" style={{ color: "oklch(0.78 0.18 85)" }}>🎄 Navidad 2026 · Felices Fiestas 🎄</p>
          </div>
          <nav className="flex flex-col gap-1 p-4">
            {allItems.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-4 rounded-xl px-4 py-3.5 text-sm font-medium transition-colors",
                    active ? "bg-primary/20 text-foreground" : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                  )}
                >
                  <Icon size={20} className={cn("shrink-0", active ? "text-primary" : "text-muted-foreground/60")} />
                  <span className="text-base">{item.label}</span>
                  {active && <span className="ml-auto h-2 w-2 rounded-full bg-primary shrink-0" />}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-white/6 p-4">
            <form action={logout}>
              <button type="submit" className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-base font-medium text-muted-foreground hover:bg-white/5 hover:text-foreground transition-colors">
                <LogOut size={20} className="shrink-0" />
                Cerrar sesión
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile bottom tabs */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-gocs-carbon/95 backdrop-blur border-t border-white/6 pb-safe print:hidden">
        <div className="grid h-16" style={{ gridTemplateColumns: `repeat(${bottomItems.length}, 1fr)` }}>
          {bottomItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold uppercase tracking-wide transition-colors",
                  active ? "text-primary" : "text-muted-foreground/60 hover:text-muted-foreground"
                )}
              >
                <Icon size={20} className={cn("shrink-0", active && "drop-shadow-[0_0_6px_oklch(0.52_0.20_25)]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* ── MAIN CONTENT ── */}
      <main
        id="main-content"
        className={cn("flex-1 px-4 pb-24 lg:pb-8 pt-16 lg:pt-8 max-w-full transition-[margin] duration-200", mainML)}
      >
        <div className="mx-auto max-w-5xl">
          {children}
        </div>
      </main>
    </>
  );
}
