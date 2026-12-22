"use client";

import { useState } from "react";
import Image from "next/image";

export function VideoPlayer({
  videoId,
  title,
  thumbSrc,
  thumbAlt = "",
  duration,
  large = false,
}: {
  videoId: string;
  title: string;
  thumbSrc: string;
  thumbAlt?: string;
  duration?: string;
  large?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const isExternal = thumbSrc.startsWith("http");

  if (playing) {
    return (
      <div style={{ position: "relative", width: "100%", aspectRatio: large ? "5/4" : "16/9", background: "#000" }}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: "none" }}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Reproducir: ${title}`}
      style={{ display: "block", width: "100%", padding: 0, border: "none", background: "none", cursor: "pointer", position: "relative", aspectRatio: large ? "5/4" : "16/9", overflow: "hidden" }}
    >
      {isExternal ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={thumbSrc} alt={thumbAlt} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform 0.5s cubic-bezier(.2,.7,.2,1)" }} />
      ) : (
        <Image src={thumbSrc} alt={thumbAlt} fill style={{ objectFit: "cover", transition: "transform 0.5s cubic-bezier(.2,.7,.2,1)" }} sizes="(max-width:860px) 100vw, 50vw" />
      )}
      {/* Play button */}
      <span aria-hidden style={{ position: "absolute", left: 0, bottom: 0, width: 72, height: 72, background: "#C4161F", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width="26" height="30" viewBox="0 0 26 30" fill="none"><path d="M2 1 L25 15 L2 29 Z" fill="#FFFFFF" /></svg>
      </span>
      {duration && (
        <span style={{ position: "absolute", right: 10, bottom: 10, background: "#0B1011", padding: "2px 8px", fontSize: 13, fontWeight: 500, color: "#E8E4DA" }}>{duration}</span>
      )}
    </button>
  );
}
