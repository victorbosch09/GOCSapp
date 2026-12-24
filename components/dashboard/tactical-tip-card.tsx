import { getTodayTip } from "@/lib/tactical-tips";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function TacticalTipCard() {
  const tip = getTodayTip();
  return (
    <Card>
      <CardHeader>
        <CardDescription>Consejo táctico del día</CardDescription>
        <CardTitle >{tip.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{tip.body}</p>
      </CardContent>
    </Card>
  );
}
