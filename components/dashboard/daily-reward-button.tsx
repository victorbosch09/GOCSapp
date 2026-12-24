"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { claimDailyReward } from "@/lib/actions/profile";
import { Button } from "@/components/ui/button";

export function DailyRewardButton({
  alreadyClaimed,
  currentStreak,
}: {
  alreadyClaimed: boolean;
  currentStreak: number;
}) {
  const [claimed, setClaimed] = useState(alreadyClaimed);
  const [streak, setStreak] = useState(currentStreak);
  const [pending, startTransition] = useTransition();

  function handleClaim() {
    startTransition(async () => {
      const result = await claimDailyReward();
      if (result.error) {
        toast.error(result.error);
      } else {
        setClaimed(true);
        if (result.streak) setStreak(result.streak);
        toast.success(`+${result.credited} cr — Racha: ${result.streak} día${result.streak !== 1 ? "s" : ""}`, {
          description: result.streak === 7 ? "¡Bonus de lealtad desbloqueado!" : result.streak === 30 ? "¡Bonus elite activado!" : undefined,
        });
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="flex flex-col">
        <span className="text-sm text-muted-foreground">Racha diaria</span>
        <span className="font-semibold tabular-nums">{streak} {streak === 1 ? "día" : "días"}</span>
      </div>
      <Button
        onClick={handleClaim}
        disabled={claimed || pending}
        className="shrink-0"
      >
        {pending ? "Reclamando…" : claimed ? "Reclamado hoy" : "Reclamar +50 cr"}
      </Button>
    </div>
  );
}
