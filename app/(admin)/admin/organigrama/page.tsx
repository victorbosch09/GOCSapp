import { requireInstructorOrStaff } from "@/lib/data/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { MemberPhotoUpload } from "@/components/admin/member-photo-upload";
import { AddMemberForm } from "@/components/admin/add-member-form";

async function getMembers() {
  const admin = createAdminClient() as any;
  const { data } = await admin
    .from("members")
    .select("id,callsign,nombre,cargo,designacion,escuadra,equipo,foto_url,orden")
    .order("escuadra").order("equipo").order("orden");
  return (data ?? []) as any[];
}

const ESCUADRA_LABEL: Record<string, string> = {
  mando: "Plana de Mando",
  echo: "Escuadra Echo",
  bravo: "Escuadra Bravo",
  sierra: "Escuadra Sierra",
  reaper: "Escuadra Reaper",
  asp: "Personal ASP",
};

const EQUIPO_LABEL: Record<string, string> = {
  red: "Echo Red",
  green: "Echo Green",
};

export default async function AdminOrganigramaPage() {
  await requireInstructorOrStaff();
  const members = await getMembers();

  const byEscuadra: Record<string, any[]> = {};
  for (const m of members) {
    const key = m.escuadra;
    if (!byEscuadra[key]) byEscuadra[key] = [];
    byEscuadra[key].push(m);
  }

  const ORDER = ["mando", "echo", "bravo", "sierra", "reaper", "asp"];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 className="text-2xl font-bold">Organigrama</h1>
          <p className="text-muted-foreground text-sm">Click en cualquier operador para cambiar su foto</p>
        </div>
        <AddMemberForm />
      </div>

      {ORDER.filter((e) => byEscuadra[e]?.length).map((escuadra) => {
        const members = byEscuadra[escuadra];
        const byEquipo: Record<string, any[]> = {};
        for (const m of members) {
          const k = m.equipo ?? "none";
          if (!byEquipo[k]) byEquipo[k] = [];
          byEquipo[k].push(m);
        }
        const hasTeams = Object.keys(byEquipo).some((k) => k !== "none");

        return (
          <div key={escuadra} style={{ marginBottom: 40 }}>
            <h2 style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.3rem", letterSpacing: "0.06em", color: "var(--foreground)", marginBottom: 16 }}>
              {ESCUADRA_LABEL[escuadra] ?? escuadra.toUpperCase()}
            </h2>
            {hasTeams ? (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
                {["red", "green"].filter((eq) => byEquipo[eq]).map((eq) => (
                  <div key={eq}>
                    <p style={{ fontSize: "0.65rem", color: "var(--muted-foreground)", letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700, marginBottom: 10 }}>
                      {EQUIPO_LABEL[eq] ?? eq}
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 10 }}>
                      {byEquipo[eq].map((m: any) => (
                        <MemberPhotoUpload key={m.id} id={m.id} callsign={m.callsign} designacion={m.designacion} fotoUrl={m.foto_url} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: 12 }}>
                {members.map((m: any) => (
                  <MemberPhotoUpload key={m.id} id={m.id} callsign={m.callsign} designacion={m.designacion} fotoUrl={m.foto_url} />
                ))}
              </div>
            )}
          </div>
        );
      })}

      {members.length === 0 && (
        <p className="text-muted-foreground text-sm">No hay miembros. Corre la migración SQL primero.</p>
      )}
    </div>
  );
}
