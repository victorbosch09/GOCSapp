import { NextResponse } from "next/server";

const CHANNEL_ID = "UC_EmWnsHKammNGvUdqIWOjQ";
const FEATURED_IDS = ["anGBqECQa-k", "nJBneiSAOPA", "xhJiBIREM24", "CXKRSvT-oGM", "jm9dAdVXPMY"];
const KEYWORDS = /gocs|arma reforger|milsim|cqb/i;

export const revalidate = 3600;

export async function GET() {
  try {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return NextResponse.json({ videos: [] });

    const xml = await res.text();
    // Parse video IDs and titles from RSS
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
      const block = m[1];
      const id = (block.match(/\/watch\?v=([^<&"]+)/) ?? block.match(/yt:videoId>([^<]+)/))?.[1] ?? "";
      const title = block.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
      return { id, title };
    });

    const latest = entries
      .filter((v) => !FEATURED_IDS.includes(v.id) && KEYWORDS.test(v.title))
      .slice(0, 3)
      .map((v) => ({
        id: v.id,
        title: v.title,
        thumbnail: `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`,
      }));

    return NextResponse.json(
      { videos: latest },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" } }
    );
  } catch {
    return NextResponse.json({ videos: [] });
  }
}
