import type { Metadata } from "next";
import Image from "next/image";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Malla GOCS 2027 | Organigrama Grupo Operacional Comando Sur",
  description: "Estructura de mando y personal del Grupo Operacional Comando Sur. Escuadras Echo, Bravo, Sierra, Reaper y personal ASP.",
};

async function getMembers() {
  try {
    const admin = createAdminClient() as any;
    const { data } = await admin
      .from("members")
      .select("id,callsign,nombre,cargo,designacion,escuadra,equipo,foto_url,orden,activo")
      .eq("activo", true)
      .order("escuadra").order("equipo").order("orden");
    return (data ?? []) as any[];
  } catch {
    return [];
  }
}

function Silhouette() {
  return (
    <svg viewBox="0 0 100 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <rect width="100" height="120" fill="#0d1415"/>
      <circle cx="50" cy="38" r="18" fill="#1e2a2b"/>
      <path d="M10 120 Q10 72 50 72 Q90 72 90 120Z" fill="#1e2a2b"/>
    </svg>
  );
}

function MemberCard({ callsign, cargo, foto_url, designacion, accent = "#A3ADAD" }: {
  callsign: string; cargo?: string | null; foto_url?: string | null; designacion?: string | null; accent?: string;
}) {
  return (
    <div style={{ border: `1px solid ${accent}22`, background: "#0d1415", borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div style={{ aspectRatio: "3/4", maxHeight: 200, background: "#0a1112", position: "relative", overflow: "hidden" }}>
        {foto_url ? (
          <Image src={foto_url} alt={callsign} fill style={{ objectFit: "cover", objectPosition: "center top" }} sizes="200px" />
        ) : (
          <Silhouette />
        )}
        {designacion && (
          <div style={{ position: "absolute", top: 8, left: 8, background: "#00000099", border: `1px solid ${accent}66`, borderRadius: 4, padding: "2px 7px", fontSize: 11, fontFamily: "monospace", color: accent, fontWeight: 700, letterSpacing: "0.08em" }}>
            {designacion}
          </div>
        )}
      </div>
      <div style={{ padding: "10px 12px 12px" }}>
        <p style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.15rem", letterSpacing: "0.06em", color: "#E8E4DA", lineHeight: 1 }}>{callsign}</p>
        {cargo && <p style={{ fontSize: "0.7rem", color: accent, marginTop: 3, fontWeight: 500, letterSpacing: "0.04em", textTransform: "uppercase" }}>{cargo}</p>}
      </div>
    </div>
  );
}

function Section({ title, subtitle, accent, children }: { title: string; subtitle?: string; accent: string; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: 48 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: subtitle ? 6 : 20 }}>
        <div style={{ width: 3, height: 24, background: accent, borderRadius: 2, flexShrink: 0 }} />
        <h2 style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.5rem", letterSpacing: "0.06em", color: "#E8E4DA", lineHeight: 1 }}>{title}</h2>
      </div>
      {subtitle && (
        <p style={{ fontSize: "0.7rem", color: accent, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 600, marginBottom: 20, paddingLeft: 15 }}>{subtitle}</p>
      )}
      {children}
    </section>
  );
}

function EmptyUnit({ accent }: { accent: string }) {
  return (
    <div style={{ border: `1px dashed ${accent}33`, borderRadius: 10, padding: "24px 20px", textAlign: "center" }}>
      <p style={{ color: `${accent}66`, fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>Miembros por asignar</p>
    </div>
  );
}

const ESCUADRA_CONFIG: Record<string, { title: string; subtitle: string; accent: string }> = {
  echo:   { title: "ESCUADRA ECHO",   subtitle: "Vanguardia · Fuerzas de Choque", accent: "#E07B39" },
  bravo:  { title: "ESCUADRA BRAVO",  subtitle: "Operaciones Especiales",          accent: "#A8D8DA" },
  sierra: { title: "ESCUADRA SIERRA", subtitle: "Reconocimiento · Francotiradores", accent: "#7EB77F" },
  reaper: { title: "ESCUADRA REAPER", subtitle: "División Aérea",                  accent: "#6BA3BE" },
};

export default async function OrganigramaPage() {
  const members = await getMembers();

  const byEscuadra: Record<string, any[]> = {};
  for (const m of members) {
    if (!byEscuadra[m.escuadra]) byEscuadra[m.escuadra] = [];
    byEscuadra[m.escuadra].push(m);
  }

  const mando  = byEscuadra["mando"]  ?? [];
  const asp    = byEscuadra["asp"]    ?? [];
  const totalActive = members.filter((m) => m.escuadra !== "asp").length;

  return (
    <div style={{ background: "#0B1011", minHeight: "100vh", padding: "80px 16px 60px", fontFamily: "'IBM Plex Sans', sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <p style={{ fontSize: "0.75rem", letterSpacing: "0.18em", color: "#A3ADAD", textTransform: "uppercase", marginBottom: 8 }}>Malla 2027</p>
          <h1 style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "clamp(2.4rem, 7vw, 4rem)", letterSpacing: "0.04em", color: "#E8E4DA", lineHeight: 1 }}>
            GRUPO OPERACIONAL<br />COMANDO SUR
          </h1>
          <div style={{ width: 48, height: 2, background: "#B3141C", margin: "16px auto 0" }} />
          <p style={{ color: "#A3ADAD", fontSize: "0.8rem", marginTop: 12 }}>4 escuadras · {totalActive} integrantes · {asp.length} ASP</p>
        </div>

        {/* Plana de Mando */}
        <Section title="PLANA DE MANDO" accent="#B3141C">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 200px))", gap: 16, justifyContent: "center" }}>
            {mando.map((m) => (
              <MemberCard key={m.id} callsign={m.callsign} cargo={m.cargo} foto_url={m.foto_url} accent="#B3141C" />
            ))}
          </div>
        </Section>

        {/* Escuadras dinámicas */}
        {["echo", "bravo", "sierra", "reaper"].map((escuadra) => {
          const cfg = ESCUADRA_CONFIG[escuadra];
          const esc = byEscuadra[escuadra] ?? [];
          const red   = esc.filter((m) => m.equipo === "red");
          const green = esc.filter((m) => m.equipo === "green");
          const solo  = esc.filter((m) => !m.equipo);
          const hasTeams = red.length > 0 || green.length > 0;

          return (
            <Section key={escuadra} title={cfg.title} subtitle={cfg.subtitle} accent={cfg.accent}>
              {hasTeams ? (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                  {[{ label: escuadra === "echo" ? "Echo Red" : "Red", members: red, accent: "#C4161F" },
                    { label: escuadra === "echo" ? "Echo Green" : "Green", members: green, accent: "#4a7c59" }]
                    .filter((t) => t.members.length > 0)
                    .map((team) => (
                      <div key={team.label}>
                        <p style={{ fontSize: "0.65rem", color: team.accent, letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 700, marginBottom: 12 }}>{team.label}</p>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 10 }}>
                          {team.members.map((m: any) => (
                            <MemberCard key={m.id} callsign={m.callsign} designacion={m.designacion} foto_url={m.foto_url} accent={team.accent} />
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              ) : solo.length > 0 ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 200px))", gap: 16 }}>
                  {solo.map((m: any) => (
                    <MemberCard key={m.id} callsign={m.callsign} designacion={m.designacion} cargo={m.cargo} foto_url={m.foto_url} accent={cfg.accent} />
                  ))}
                </div>
              ) : (
                <EmptyUnit accent={cfg.accent} />
              )}
            </Section>
          );
        })}

        {/* ASP */}
        {asp.length > 0 && (
          <Section title="PERSONAL ASP" accent="#A3ADAD">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {asp.map((m: any) => (
                <div key={m.id} style={{ background: "#0d1415", border: "1px solid #1e2a2b", borderRadius: 8, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#1e2a2b", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden", position: "relative" }}>
                    {m.foto_url ? (
                      <Image src={m.foto_url} alt={m.callsign} fill style={{ objectFit: "cover" }} sizes="36px" />
                    ) : (
                      <svg viewBox="0 0 36 44" width="20" height="20" fill="none">
                        <circle cx="18" cy="13" r="7" fill="#A3ADAD44"/>
                        <path d="M2 44 Q2 24 18 24 Q34 24 34 44Z" fill="#A3ADAD44"/>
                      </svg>
                    )}
                  </div>
                  <div>
                    <p style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 800, fontSize: "1rem", letterSpacing: "0.06em", color: "#E8E4DA", lineHeight: 1 }}>{m.callsign}</p>
                    <p style={{ fontSize: "0.65rem", color: "#A3ADAD", marginTop: 2, letterSpacing: "0.06em" }}>ASP</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

      </div>
    </div>
  );
}
