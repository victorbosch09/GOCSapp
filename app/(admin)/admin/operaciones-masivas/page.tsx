import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAllProfiles, getAllSkillsForAdmin } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BulkOpsPanel } from "@/components/admin/bulk-ops-panel";

export const metadata: Metadata = { title: "Operaciones en Lote — Mando G.O.C.S." };

export default async function AdminBulkOpsPage() {
  const [profiles, skills] = await Promise.all([getAllProfiles(), getAllSkillsForAdmin()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Operaciones en Lote" description="Selecciona múltiples operadores y aplica módulos, bonos, sanciones o recompensas de una sola vez." />
      <Card>
        <CardHeader>
          <CardTitle>Panel de operaciones</CardTitle>
          <CardDescription>
            Marca los operadores en la tabla y configura la operación a la derecha.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <BulkOpsPanel profiles={profiles} skills={skills} />
        </CardContent>
      </Card>
    </div>
  );
}
