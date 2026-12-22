import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Organigrama | GOCS Milsim",
  description: "Estructura jerárquica del Grupo Operacional Comando Sur. Plana de mando, escuadras y operadores activos en Arma Reforger.",
  alternates: { canonical: "https://www.gocsmilsim.com/organigrama" },
};

const ESCUADRAS = ["Echo", "Bravo", "Sierra", "Reaper", "Reserva", "Hades"];
const escuadraColor: Record<string, string> = {
  Echo: "#A8D8DA", Bravo: "#C4161F", Sierra: "#E0A93A", Reaper: "#7B9EA8", Hades: "#8B7EC8", Reserva: "#A3ADAD",
};

async function getRoster() {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("profiles")
      .select("callsign,rank,escuadra,is_command_staff")
      .eq("approved", true)
      .order("escuadra", { ascending: true })
      .order("callsign", { ascending: true });
    return data ?? [];
  } catch { return []; }
}

export default async function OrganigramaPage() {
  const roster = await getRoster();

  const command = roster.filter((p: any) => p.is_command_staff);
  const byEscuadra: Record<string, any[]> = {};
  for (const p of roster.filter((p: any) => !p.is_command_staff)) {
    const e = p.escuadra ?? "Sin unidad";
    if (!byEscuadra[e]) byEscuadra[e] = [];
    byEscuadra[e].push(p);
  }

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", minHeight: "100vh", paddingTop: 68 }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "clamp(48px,5vw,72px) 24px" }}>
        <h1 style={{ margin: "0 0 8px", fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: "clamp(56px,8vw,110px)", lineHeight: 0.88, textTransform: "uppercase" }}>
          Malla<br /><span style={{ color: "#C4161F" }}>GOCS</span>
        </h1>
        <p style={{ margin: "0 0 56px", color: "#A3ADAD", fontSize: 17 }}>Estructura jerárquica del Grupo Operacional Comando Sur · Arma Reforger</p>

        {/* Plana de Mando */}
        {command.length > 0 && (
          <section style={{ marginBottom: 56 }}>
            <h2 style={{ margin: "0 0 20px", fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: "#A3ADAD" }}>Plana de Mando</h2>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {command.map((p: any) => (
                <div key={p.callsign} style={{ background: "#131A1C", border: "1px solid rgba(255,255,255,0.1)", padding: "12px 20px", display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: 16 }}>{p.callsign}</span>
                  {p.rank && <span style={{ color: "#A3ADAD", fontSize: 13 }}>{p.rank}</span>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Escuadras */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(320px,100%),1fr))", gap: 32 }}>
          {ESCUADRAS.map((esc) => {
            const members = byEscuadra[esc] ?? [];
            if (members.length === 0) return null;

            // Group by rank
            const byRank: Record<string, any[]> = {};
            for (const m of members) {
              const r = m.rank ?? "Operador";
              if (!byRank[r]) byRank[r] = [];
              byRank[r].push(m);
            }

            return (
              <div key={esc} style={{ background: "#131A1C", border: `1px solid ${escuadraColor[esc] ?? "#A3ADAD"}30` }}>
                <div style={{ padding: "16px 20px", borderBottom: `2px solid ${escuadraColor[esc] ?? "#A3ADAD"}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <h2 style={{ margin: 0, fontFamily: "var(--font-sofia,Impact,sans-serif)", fontWeight: 900, fontSize: 32, letterSpacing: "-0.01em" }}>{esc.toUpperCase()}</h2>
                  <span style={{ fontSize: 13, color: "#A3ADAD" }}>{members.length} op.</span>
                </div>
                <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
                  {Object.entries(byRank).map(([rank, ops]) => (
                    <div key={rank}>
                      <p style={{ margin: "0 0 6px", fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#A3ADAD" }}>{rank}</p>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {ops.map((op) => (
                          <span key={op.callsign} style={{ background: `${escuadraColor[esc] ?? "#A3ADAD"}18`, border: `1px solid ${escuadraColor[esc] ?? "#A3ADAD"}40`, padding: "4px 10px", fontSize: 14, fontWeight: 500 }}>
                            {op.callsign}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {roster.length === 0 && (
          <p style={{ color: "#A3ADAD" }}>Datos del organigrama en preparación.</p>
        )}
      </div>
    </div>
  );
}
