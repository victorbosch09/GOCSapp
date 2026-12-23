"use client";

import { useEffect, useRef, useState } from "react";

type Member = { username: string; status: string; avatar_url: string | null; activity: string };
type Data = { onlineCount: number; totalMembers: number | null; members: Member[] };

export function DiscordWidget() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  async function load() {
    if (document.hidden) return;
    try {
      const res = await fetch("/api/discord");
      if (!res.ok) { setError(true); return; }
      const json = await res.json();
      if (json.error) { setError(true); return; }
      setData(json);
      setError(false);
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    load();
    intervalRef.current = setInterval(load, 60_000);
    const onVisibility = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const statusColor = (s: string) => s === "idle" ? "#E0A93A" : s === "dnd" ? "#C4161F" : "#A8D8DA";

  return (
    <div style={{ background: "#0B1011", color: "#E8E4DA", padding: "26px 28px 22px" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, paddingBottom: 20 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/parche.png" alt="" style={{ width: 48, height: 48 }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontWeight: 600, fontSize: 18, lineHeight: 1.3 }}>Grupo Operacional Comando Sur</span>
          {!error && data ? (
            <span style={{ color: "#A8D8DA", fontSize: 15 }}>
              {data.onlineCount} en línea{data.totalMembers ? ` · ${data.totalMembers} miembros` : ""}
            </span>
          ) : !error ? (
            <span style={{ color: "#A3ADAD", fontSize: 15 }}>Cargando...</span>
          ) : null}
        </div>
      </div>

      {/* Members list */}
      {!error && data && data.members.length > 0 && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {data.members.map((m, i) => (
            <li key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "11px 0", borderTop: "1px solid #243032" }}>
              <span aria-hidden style={{ position: "relative", flex: "0 0 38px", height: 38, background: "#243032", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--font-sofia, Impact, sans-serif)", fontWeight: 800, fontSize: 21 }}>
                {m.username.charAt(0).toUpperCase()}
                <span style={{ position: "absolute", right: -4, bottom: -4, width: 11, height: 11, borderRadius: "50%", border: "3px solid #0B1011", background: statusColor(m.status) }} />
              </span>
              <span style={{ fontWeight: 500, flex: "1 1 auto", fontSize: 15 }}>{m.username}</span>
              <span style={{ color: "#A3ADAD", fontSize: 14, textAlign: "right" }}>{m.activity}</span>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p style={{ margin: 0, color: "#A3ADAD", fontSize: 15 }}>Discord no disponible en este momento.</p>
      )}
    </div>
  );
}
