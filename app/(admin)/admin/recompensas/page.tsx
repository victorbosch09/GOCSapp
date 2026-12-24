import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAllProfiles, getRecentRewards } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RewardForm } from "@/components/admin/reward-form";
import { RewardList } from "@/components/admin/reward-list";

export const metadata: Metadata = { title: "Recompensas — Mando G.O.C.S." };

export default async function AdminRecompensasPage() {
  const [profiles, rewards] = await Promise.all([getAllProfiles(), getRecentRewards()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Recompensas" description="Reconocimientos manuales, con o sin créditos." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Nueva recompensa</CardTitle>
          </CardHeader>
          <CardContent>
            <RewardForm profiles={profiles.filter((p) => p.approved)} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Últimas entregadas</CardTitle>
            <CardDescription>{rewards.length} registros recientes.</CardDescription>
          </CardHeader>
          <CardContent>
            <RewardList rewards={rewards} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
