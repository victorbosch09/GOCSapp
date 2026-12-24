import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAllProfiles, getSanctionTypes, getRecentSanctions } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { SanctionForm } from "@/components/admin/sanction-form";
import { SanctionList } from "@/components/admin/sanction-list";

export const metadata: Metadata = { title: "Sanciones — Mando G.O.C.S." };

export default async function AdminSancionesPage() {
  const [profiles, sanctionTypes, recent] = await Promise.all([
    getAllProfiles(),
    getSanctionTypes(),
    getRecentSanctions(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Sanciones" description="Catálogo de faltas del clan (leve → extrema) y descuento opcional en créditos." />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Aplicar sanción</CardTitle>
            <CardDescription>Queda registrada en el historial del soldado.</CardDescription>
          </CardHeader>
          <CardContent>
            <SanctionForm profiles={profiles.filter((p) => p.approved)} sanctionTypes={sanctionTypes} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Sanciones aplicadas</CardTitle>
            <CardDescription>Editables y borrables por si hay un error de carga.</CardDescription>
          </CardHeader>
          <CardContent>
            <SanctionList sanctions={recent} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
