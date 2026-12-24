import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getAuditLog } from "@/lib/data/admin";
import { requireCommandStaff } from "@/lib/data/profile";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AuditLogTable } from "@/components/admin/audit-log-table";

export const metadata: Metadata = { title: "Auditoría — Mando G.O.C.S." };

export default async function AdminAuditoriaPage() {
  await requireCommandStaff();
  const entries = await getAuditLog(500);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Auditoría" description={<>Últimas {entries.length} acciones sensibles del mando: cambios de rango de mando, ajustes manuales, ediciones y borrados de movimientos, borrado de cuentas.</>} />
      <Card>
        <CardHeader>
          <CardTitle>Registro completo</CardTitle>
          <CardDescription>Busca por operador o filtra por tipo de acción.</CardDescription>
        </CardHeader>
        <CardContent>
          <AuditLogTable entries={entries} />
        </CardContent>
      </Card>
    </div>
  );
}
