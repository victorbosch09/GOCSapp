import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import type { Achievement } from "@/lib/achievements";

export function AchievementsCard({ achievements }: { achievements: Achievement[] }) {
  const earnedCount = achievements.filter((a) => a.earned).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Logros</CardTitle>
        <CardDescription>
          {earnedCount}/{achievements.length} desbloqueados.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-2">
        {achievements.map((a) => (
          <div
            key={a.id}
            title={a.description}
            className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center ${
              a.earned ? "border-transparent bg-secondary" : "border-border text-muted-foreground"
            }`}
          >
            <span className={`text-2xl ${a.earned ? "" : "opacity-40 grayscale"}`} aria-hidden="true">{a.emoji}</span>
            <span className="text-[11px] leading-tight font-medium">{a.label}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
