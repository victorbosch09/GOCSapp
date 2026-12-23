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
        background: "#0d1415",
        border: "1px solid #1e2a2b",
        borderRadius: 10,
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
      <div style={{ aspectRatio: "3/4", maxHeight: 180, background: "#0a1112", position: "relative", overflow: "hidden" }}>
        {preview ? (
          <Image src={preview} alt={callsign} fill style={{ objectFit: "cover", objectPosition: "center top" }} sizes="160px" />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg viewBox="0 0 100 120" fill="none" width="60" height="72">
              <circle cx="50" cy="38" r="18" fill="#1e2a2b"/>
              <path d="M10 120 Q10 72 50 72 Q90 72 90 120Z" fill="#1e2a2b"/>
            </svg>
          </div>
        )}
        {designacion && (
          <div style={{ position: "absolute", top: 6, left: 6, background: "#00000099", border: "1px solid #E07B3966", borderRadius: 4, padding: "2px 6px", fontSize: 10, fontFamily: "monospace", color: "#E07B39", fontWeight: 700 }}>
            {designacion}
          </div>
        )}
        <div style={{ position: "absolute", inset: 0, background: "#00000055", display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, transition: "opacity 0.15s" }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "0")}
        >
          <span style={{ color: "#fff", fontSize: 12, fontWeight: 600, letterSpacing: "0.06em" }}>
            {pending ? "SUBIENDO…" : "CAMBIAR FOTO"}
          </span>
        </div>
      </div>
      <div style={{ padding: "8px 10px 10px" }}>
        <p style={{ fontFamily: "'Sofia Sans Extra Condensed', sans-serif", fontWeight: 900, fontSize: "1rem", color: "#E8E4DA", lineHeight: 1 }}>{callsign}</p>
        {err && <p style={{ fontSize: "0.6rem", color: "#B3141C", marginTop: 3 }}>{err}</p>}
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={handleFile} />
    </div>
  );
}
