import { NextResponse } from "next/server";

const GUILD_ID = "1466286768641937666";
const INVITE_CODE = "kzbSFvC3te";

// Bots to exclude (by username substring, case-insensitive)
const BOT_NAMES = [
  "[BOT] Forms",
  "[BOT] Nekotina",
  "[BOT] Plana de M",
  "Apollo",
  "Cosmos+",
  "DISBOARD",
  "FlaviBot",
  "Koya",
  "PatchBot",
];

function isBot(username: string) {
  return BOT_NAMES.some((b) => username.toLowerCase().includes(b.toLowerCase()));
}

export const revalidate = 60; // 60s cache

export async function GET() {
  try {
    const [widgetRes, inviteRes] = await Promise.allSettled([
      fetch(`https://discord.com/api/guilds/${GUILD_ID}/widget.json`, {
        next: { revalidate: 60 },
      }),
      fetch(`https://discord.com/api/v10/invites/${INVITE_CODE}?with_counts=true`, {
        next: { revalidate: 300 },
      }),
    ]);

    if (widgetRes.status === "rejected" || !widgetRes.value.ok) {
      return NextResponse.json({ error: "discord_unavailable" }, { status: 503 });
    }

    const widget = await widgetRes.value.json();
    const invite = inviteRes.status === "fulfilled" && inviteRes.value.ok
      ? await inviteRes.value.json()
      : null;

    const totalMembers: number = invite?.approximate_member_count ?? null;

    // Filter bots
    const rawMembers: Array<{
      id: string;
      username: string;
      status: string;
      avatar_url?: string;
      game?: { name: string };
      channel_id?: string;
    }> = (widget.members ?? []).filter((m: { username: string }) => !isBot(m.username));

    // Build channel map
    const channelMap: Record<string, string> = {};
    for (const ch of widget.channels ?? []) {
      channelMap[ch.id] = ch.name;
    }

    // Sort: voice first, then Arma Reforger, then [tag] callsigns, then rest
    const sorted = [...rawMembers].sort((a, b) => {
      const score = (m: typeof a) => {
        if (m.channel_id) return 0;
        if (m.game?.name === "Arma Reforger") return 1;
        if (m.username.startsWith("[")) return 2;
        return 3;
      };
      return score(a) - score(b);
    });

    const members = sorted.slice(0, 7).map((m) => ({
      username: m.username,
      status: m.status,
      avatar_url: m.avatar_url ?? null,
      activity: m.channel_id
        ? `En voz, ${channelMap[m.channel_id] ?? "voz"}`
        : m.game?.name === "Arma Reforger"
        ? "Arma Reforger"
        : m.status === "idle"
        ? "Ausente"
        : "En línea",
    }));

    // Online count: if widget hit 100 members use presence_count - bot estimate
    const onlineCount =
      (widget.members?.length ?? 0) >= 100
        ? Math.max(0, (widget.presence_count ?? 0) - 1)
        : rawMembers.length;

    return NextResponse.json(
      { onlineCount, totalMembers, members },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" } }
    );
  } catch {
    return NextResponse.json({ error: "discord_unavailable" }, { status: 503 });
  }
}
