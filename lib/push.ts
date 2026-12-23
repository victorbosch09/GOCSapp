import "server-only";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

function getWebPush() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const sub = process.env.VAPID_SUBJECT ?? "mailto:admin@gocsmilsim.com";
  if (!pub || !priv) return null;
  webpush.setVapidDetails(sub, pub, priv);
  return webpush;
}

export interface PushPayload {
  title: string;
  body?: string;
  url?: string;
  tag?: string;
  requireInteraction?: boolean;
}

export async function sendPushToUser(userId: string, payload: PushPayload) {
  const wp = getWebPush();
  if (!wp) return;
  const admin = createAdminClient() as any;
  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("endpoint, keys")
    .eq("user_id", userId);

  if (!subs || subs.length === 0) return;

  await Promise.allSettled(
    subs.map((sub: any) =>
      wp
        .sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload))
        .catch((err: any) => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint).then(() => {});
          }
        })
    )
  );
}

export async function sendPushToAll(payload: PushPayload) {
  const wp = getWebPush();
  if (!wp) return;
  const admin = createAdminClient() as any;
  const { data: subs } = await admin.from("push_subscriptions").select("user_id, endpoint, keys");
  if (!subs || subs.length === 0) return;

  await Promise.allSettled(
    subs.map((sub: any) =>
      wp
        .sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload))
        .catch((err: any) => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint).then(() => {});
          }
        })
    )
  );
}

export async function sendPushToSquad(squad: string, payload: PushPayload) {
  const wp = getWebPush();
  if (!wp) return;
  const admin = createAdminClient() as any;
  const { data: profiles } = await admin
    .from("profiles")
    .select("id")
    .eq("squad", squad)
    .eq("approved", true);

  if (!profiles || profiles.length === 0) return;
  const ids = profiles.map((p: any) => p.id);

  const { data: subs } = await admin
    .from("push_subscriptions")
    .select("endpoint, keys")
    .in("user_id", ids);

  if (!subs || subs.length === 0) return;

  await Promise.allSettled(
    subs.map((sub: any) =>
      wp
        .sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, JSON.stringify(payload))
        .catch((err: any) => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            admin.from("push_subscriptions").delete().eq("endpoint", sub.endpoint).then(() => {});
          }
        })
    )
  );
}
