"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/#unidad", label: "La unidad" },
  { href: "/#videos", label: "Videos" },
  { href: "/#discord", label: "Discord" },
  { href: "/#ingreso", label: "Cómo entrar" },
  { href: "/blog", label: "Blog" },
  { href: "/organigrama", label: "Organigrama" },
];

export function PublicNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const bg = !isHome || scrolled ? "rgba(11,16,17,0.97)" : "transparent";
  const borderBottom = !isHome || scrolled ? "1px solid rgba(255,255,255,0.08)" : "none";

  return (
    <>
      <header
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          background: bg,
          borderBottom,
          backdropFilter: scrolled ? "blur(12px)" : "none",
          transition: "background 0.25s, border-color 0.25s",
        }}
      >
        <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 24px", height: 68, display: "flex", alignItems: "center", gap: 32 }}>
          {/* Logo */}
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: 12, textDecoration: "none", color: "#E8E4DA", marginRight: "auto", flexShrink: 0 }}>
            <Image src="/img/parche.png" alt="GOCS" width={44} height={44} style={{ display: "block" }} />
            <span style={{ fontFamily: "var(--font-sofia), Impact, sans-serif", fontWeight: 900, fontSize: 30, lineHeight: 1, letterSpacing: "-0.01em" }}>GOCS</span>
          </Link>

          {/* Desktop nav */}
          <nav aria-label="Principal" style={{ display: "flex", gap: "0 20px", alignItems: "center" }} className="gocs-desktnav">
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} style={{ textDecoration: "none", fontSize: 15, fontWeight: 500, color: "#E8E4DA", padding: "8px 0", whiteSpace: "nowrap" }}>
                {l.label}
              </Link>
            ))}
            <Link href={isLoggedIn ? "/dashboard" : "/login"} style={{ textDecoration: "none", fontSize: 15, fontWeight: 500, color: "#A3ADAD", padding: "8px 0", marginLeft: 6 }}>
              {isLoggedIn ? "Mi portal" : "Ingresar"}
            </Link>
          </nav>

          {/* CTA */}
          <Link href="/registro" className="gocs-desktnav" style={{ background: "#C4161F", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 15, padding: "10px 20px", flexShrink: 0, whiteSpace: "nowrap" }}>
            Postularme
          </Link>

          {/* Mobile hamburger + fixed CTA */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }} className="gocs-mobilenav">
            <Link href="/registro" style={{ background: "#C4161F", color: "#FFFFFF", textDecoration: "none", fontWeight: 600, fontSize: 14, padding: "9px 16px", whiteSpace: "nowrap" }}>
              Postularme
            </Link>
            <button
              type="button"
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              onClick={() => setMenuOpen((o) => !o)}
              style={{ background: "none", border: "none", cursor: "pointer", padding: 8, color: "#E8E4DA", display: "flex", alignItems: "center" }}
            >
              {menuOpen ? (
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><line x1="3" y1="3" x2="19" y2="19" stroke="#E8E4DA" strokeWidth="2" strokeLinecap="round"/><line x1="19" y1="3" x2="3" y2="19" stroke="#E8E4DA" strokeWidth="2" strokeLinecap="round"/></svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 22 22" fill="none"><line x1="3" y1="6" x2="19" y2="6" stroke="#E8E4DA" strokeWidth="2" strokeLinecap="round"/><line x1="3" y1="11" x2="19" y2="11" stroke="#E8E4DA" strokeWidth="2" strokeLinecap="round"/><line x1="3" y1="16" x2="19" y2="16" stroke="#E8E4DA" strokeWidth="2" strokeLinecap="round"/></svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {menuOpen && (
          <div style={{ background: "rgba(11,16,17,0.98)", borderTop: "1px solid rgba(255,255,255,0.08)", padding: "16px 24px 24px" }}>
            <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {NAV_LINKS.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)} style={{ textDecoration: "none", fontSize: 20, fontWeight: 500, color: "#E8E4DA", padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                  {l.label}
                </Link>
              ))}
              <Link href={isLoggedIn ? "/dashboard" : "/login"} onClick={() => setMenuOpen(false)} style={{ textDecoration: "none", fontSize: 20, fontWeight: 500, color: "#A3ADAD", padding: "12px 0" }}>
                {isLoggedIn ? "Mi portal" : "Ingresar"}
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* Responsive helper styles */}
      <style>{`
        .gocs-desktnav { display: flex !important; }
        .gocs-mobilenav { display: none !important; }
        @media (max-width: 860px) {
          .gocs-desktnav { display: none !important; }
          .gocs-mobilenav { display: flex !important; }
        }
        a[href]:focus-visible { outline: 3px solid #A8D8DA; outline-offset: 3px; }
        button:focus-visible { outline: 3px solid #A8D8DA; outline-offset: 3px; }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
      `}</style>
    </>
  );
}
