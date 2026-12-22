"use client";

import { useEffect, useState } from "react";
import { VideoPlayer } from "./video-player";

type Video = { id: string; title: string; thumbnail: string };

export function LatestVideos() {
  const [videos, setVideos] = useState<Video[]>([]);

  useEffect(() => {
    fetch("/api/youtube")
      .then((r) => r.json())
      .then((d) => setVideos(d.videos ?? []))
      .catch(() => {});
  }, []);

  if (videos.length === 0) return null;

  return (
    <div style={{ marginTop: 48 }}>
      <p style={{ margin: "0 0 20px", fontSize: 13, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#A3ADAD" }}>Últimas publicaciones</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))", gap: 24 }}>
        {videos.map((v) => (
          <div key={v.id} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <VideoPlayer videoId={v.id} title={v.title} thumbSrc={v.thumbnail} thumbAlt="" />
            <span style={{ fontWeight: 600, fontSize: 16, lineHeight: 1.3, color: "#E8E4DA" }}>{v.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
