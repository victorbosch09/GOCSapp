import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendPushToUser } from "@/lib/push";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const admin = createAdminClient() as any;

  const today = new Date();
  const isTuesday = today.getDay() === 2;
  if (!isTuesday) return NextResponse.json({ skipped: "Not Tuesday" });

  const dateStr = today.toISOString().split("T")[0];

  const { data: event } = await admin
    .from("events")
    .select("id, title")
    .eq("event_date", dateStr)
    .in("event_type", ["entrenamiento", "operacion"])
    .maybeSingle();

  if (!event) return NextResponse.json({ skipped: "No event today" });

  const { data: profiles } = await admin
    .from("profiles")
    .select("id")
    .eq("approved", true);

  if (!profiles) return NextResponse.json({ ok: true, sent: 0 });

  const { data: attended } = await admin
    .from("event_rsvps")
    .select("profile_id")
    .eq("event_id", event.id);

  const attendedIds = new Set((attended ?? []).map((a: any) => a.profile_id));
  const pending = profiles.filter((p: any) => !attendedIds.has(p.id));

  let sent = 0;
  for (const p of pending) {
    await sendPushToUser(p.id, {
      title: "Marca tu asistencia",
      body: `Tienes el entrenamiento de hoy sin marcar: ${event.title}`,
      url: "/asistencia",
      tag: "asistencia-reminder",
      requireInteraction: true,
    }).catch(() => {});
    sent++;
  }

  return NextResponse.json({ ok: true, sent });
}
