import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getRanks } from "@/lib/data/admin";
import { RankEditor } from "@/components/admin/rank-editor";

export const metadata: Metadata = { title: "Rangos — Mando G.O.C.S." };

export default async function AdminRangosPage() {
  const ranks = await getRanks();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Rangos" description="Sueldo semanal, descripción y requisito de ascenso por rango. El nombre y la abreviatura no se editan aquí para no romper referencias del historial." />
      <RankEditor ranks={ranks} />
    </div>
  );
}
