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
        className="inline-flex min-h-10 items-center rounded-[0.625rem] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
      >
        Añadir operador
      </button>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "oklch(0.08 0.006 211 / 72%)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 18, padding: 24, color: "var(--foreground)", width: "100%", maxWidth: 440 }}>
        <h3 style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.9rem", marginBottom: 20 }}>
          Nuevo operador
        </h3>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-sm font-medium">Callsign *</label>
              <input name="callsign" required placeholder="DUSTY" className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base" />
            </div>
            <div>
              <label className="text-sm font-medium">Nombre real</label>
              <input name="nombre" placeholder="Victor" className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-sm font-medium">Designación</label>
              <input name="designacion" placeholder="E-14" className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base" />
            </div>
            <div>
              <label className="text-sm font-medium">Cargo</label>
              <input name="cargo" placeholder="Fusilero" className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base" />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label className="text-sm font-medium">Escuadra *</label>
              <select name="escuadra" required value={escuadra} onChange={(e) => setEscuadra(e.target.value)}
                className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base">
                {ESCUADRAS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
              </select>
            </div>
            {escuadra === "echo" && (
              <div>
                <label className="text-sm font-medium">Equipo</label>
                <select name="equipo" className="mt-1 w-full rounded-[0.625rem] border border-input bg-background px-3 py-2.5 text-base">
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
