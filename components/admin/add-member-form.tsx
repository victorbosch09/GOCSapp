"use client";

import { useState, useTransition } from "react";
import { addMember } from "@/lib/actions/organigrama";

const ESCUADRAS = [
  { value: "mando",  label: "Plana de Mando" },
  { value: "echo",   label: "Escuadra Echo" },
  { value: "bravo",  label: "Escuadra Bravo" },
  { value: "sierra", label: "Escuadra Sierra" },
  { value: "reaper", label: "Escuadra Reaper" },
  { value: "asp",    label: "Personal ASP" },
];

export function AddMemberForm() {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState("");
  const [escuadra, setEscuadra] = useState("echo");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fd = new FormData(e.currentTarget);
    const data = {
      callsign:    (fd.get("callsign") as string).trim(),
      nombre:      (fd.get("nombre") as string).trim(),
      cargo:       (fd.get("cargo") as string).trim(),
      designacion: (fd.get("designacion") as string).trim(),
      escuadra:    fd.get("escuadra") as string,
      equipo:      fd.get("equipo") as string,
    };
    startTransition(async () => {
      const res = await addMember(data);
      if (res?.error) { setErr(res.error); return; }
      setOpen(false);
      (e.target as HTMLFormElement).reset();
      setEscuadra("echo");
    });
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        + Añadir operador
      </button>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#00000088", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, padding: 28, width: "100%", maxWidth: 440 }}>
        <h3 style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.4rem", letterSpacing: "0.06em", marginBottom: 20 }}>
          NUEVO OPERADOR
        </h3>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Callsign *</label>
              <input name="callsign" required placeholder="DUSTY" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Nombre real</label>
              <input name="nombre" placeholder="Victor" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Designación</label>
              <input name="designacion" placeholder="E-14" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Cargo</label>
              <input name="cargo" placeholder="Fusilero" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Escuadra *</label>
              <select name="escuadra" required value={escuadra} onChange={(e) => setEscuadra(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                {ESCUADRAS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
              </select>
            </div>
            {escuadra === "echo" && (
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Equipo</label>
                <select name="equipo" className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm">
                  <option value="">— Sin equipo —</option>
                  <option value="red">Echo Red</option>
                  <option value="green">Echo Green</option>
                </select>
              </div>
            )}
          </div>

          {err && <p className="text-sm text-destructive">{err}</p>}

          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
            <button type="button" onClick={() => setOpen(false)}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted">
              Cancelar
            </button>
            <button type="submit" disabled={pending}
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {pending ? "Guardando…" : "Añadir"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
