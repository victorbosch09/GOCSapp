import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import {
  getAllProfiles,
  getContractBonusTypes,
  getContractRiskLevels,
  getRecentContracts,
} from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ContractForm } from "@/components/admin/contract-form";
import { ContractList } from "@/components/admin/contract-list";

export const metadata: Metadata = { title: "Contratos — Mando G.O.C.S." };

export default async function AdminContratosPage() {
  const [profiles, bonusTypes, riskLevels, contracts] = await Promise.all([
    getAllProfiles(),
    getContractBonusTypes(),
    getContractRiskLevels(),
    getRecentContracts(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Pago por contrato" description="Marca los logros del contrato: el nivel de riesgo queda como dato de registro, sin multiplicador automático." />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Nuevo contrato</CardTitle>
            <CardDescription>Genera un bono por soldado seleccionado.</CardDescription>
          </CardHeader>
          <CardContent>
            <ContractForm
              profiles={profiles.filter((p) => p.approved)}
              bonusTypes={bonusTypes}
              riskLevels={riskLevels}
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Historial de contratos</CardTitle>
            <CardDescription>Editable/borrable por si hay un error de carga.</CardDescription>
          </CardHeader>
          <CardContent>
            <ContractList contracts={contracts} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
