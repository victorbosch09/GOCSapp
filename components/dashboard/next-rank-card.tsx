import Link from "next/link";
import { formatCredits } from "@/lib/format";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import type { Rank } from "@/types/database";

export function NextRankCard({
  currentRank,
  ranks,
}: {
  currentRank: Rank | null;
  ranks: Rank[];
}) {
  const sorted = [...ranks].sort((a, b) => a.sort_order - b.sort_order);
  const nextRank = currentRank
    ? sorted.find((r) => r.sort_order > currentRank.sort_order)
    : sorted[0];

  return (
    <Card className="sup-hueso">
      <CardHeader>
        <CardDescription>Próximo rango</CardDescription>
        <p className="font-heading text-[3.1rem]! leading-[0.9]!">
          {nextRank ? nextRank.name : "Rango máximo"}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {nextRank ? (
          <>
            <p>
              {nextRank.abbreviation}, sueldo semanal de {formatCredits(nextRank.weekly_wage)}
            </p>
            {nextRank.promotion_requirement && (
              <p className="text-sm text-muted-foreground">{nextRank.promotion_requirement}</p>
            )}
            <Link href="/perfil#progresion" className="mt-1 inline-flex min-h-10 items-center self-start rounded-[0.625rem] bg-primary px-4 text-sm font-semibold text-white">
              Ver mi progresión
            </Link>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Ya alcanzaste el rango más alto del escalafón.</p>
        )}
      </CardContent>
    </Card>
  );
}
