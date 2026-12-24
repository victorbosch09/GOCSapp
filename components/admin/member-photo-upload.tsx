"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { uploadMemberPhoto } from "@/lib/actions/organigrama";

export function MemberPhotoUpload({
  id, callsign, designacion, fotoUrl,
}: {
  id: string; callsign: string; designacion?: string | null; fotoUrl?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(fotoUrl ?? null);
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState("");

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setErr("");
    const fd = new FormData();
    fd.append("id", id);
    fd.append("file", file);
    startTransition(async () => {
      const res = await uploadMemberPhoto(fd);
      if (res?.error) setErr(res.error);
    });
  }

  return (
    <div
      style={{
        background: "var(--card)",
        borderRadius: 16,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        cursor: "pointer",
        opacity: pending ? 0.6 : 1,
        transition: "opacity 0.2s",
      }}
      onClick={() => inputRef.current?.click()}
      title="Click para cambiar foto"
    >
      <div style={{ aspectRatio: "3/4", maxHeight: 180, background: "var(--secondary)", position: "relative", overflow: "hidden" }}>
        {preview ? (
          <Image src={preview} alt={callsign} fill style={{ objectFit: "cover", objectPosition: "center top" }} sizes="160px" />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg viewBox="0 0 100 120" fill="none" width="60" height="72">
              <circle cx="50" cy="38" r="18" fill="oklch(0.36 0.018 205)"/>
              <path d="M10 120 Q10 72 50 72 Q90 72 90 120Z" fill="oklch(0.36 0.018 205)"/>
            </svg>
          </div>
        )}
        {designacion && (
          <div style={{ position: "absolute", top: 6, left: 6, background: "oklch(0.168 0.008 211 / 80%)", borderRadius: 6, padding: "2px 6px", fontSize: 12, color: "var(--hueso)", fontWeight: 700 }}>
            {designacion}
          </div>
        )}
        <div style={{ position: "absolute", inset: 0, background: "oklch(0 0 0 / 45%)", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.15s" }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0")}
        >
          <span style={{ color: "oklch(1 0 0)", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em" }}>
            {pending ? "SUBIENDO…" : "CAMBIAR FOTO"}
          </span>
        </div>
      </div>
      <div style={{ padding: "12px 14px 14px" }}>
        <p style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1.5rem", color: "var(--foreground)", lineHeight: 1 }}>{callsign}</p>
        {err && <p style={{ fontSize: "0.8rem", color: "var(--destructive)", marginTop: 3 }}>{err}</p>}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={handleFile} />
    </div>
  );
}
