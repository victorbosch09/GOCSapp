import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getTreasury, getTreasuryTransactions, getTreasuryBalanceHistory } from "@/lib/data/treasury";
import { formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendChart } from "@/components/ui/trend-chart";
import { TreasuryPanel } from "@/components/admin/treasury-panel";

export const metadata: Metadata = { title: "Tesorería — Mando G.O.C.S." };

export default async function AdminTesoreriaPage() {
  const [treasury, transactions, balanceHistory] = await Promise.all([
    getTreasury(),
    getTreasuryTransactions(),
    getTreasuryBalanceHistory(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Tesorería del GOCS" description="Presupuesto general de la organización: separado de los saldos individuales. De aquí sale la nómina semanal y los gastos de armamento/generales." />
      {treasury && <TreasuryPanel treasury={treasury} transactions={transactions} />}
      {balanceHistory.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Evolución del saldo</CardTitle>
            <CardDescription>Balance acumulado semana a semana desde el primer movimiento.</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              mode="line"
              data={balanceHistory.map((w) => ({ label: formatDate(w.weekOf), value: w.balance }))}
              unit="credits"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
