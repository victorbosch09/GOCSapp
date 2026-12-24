"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cambiarEstadoSesion, publicarSesion } from "@/lib/actions/metricas";
import { toast } from "sonner";

const NEXT_ESTADO: Record<string, { label: string; estado: string }> = {
  programada: { label: "Abrir", estado: "abierta" },
  abierta: { label: "Pasar a revisión", estado: "en_revision" },
  en_revision: { label: "Publicar notas", estado: "publicada" },
};

export function SessionEstadoForm({
  sesionId,
  estadoActual,
}: {
  sesionId: string;
  estadoActual: string;
}) {
  const [pending, startTransition] = useTransition();
  const next = NEXT_ESTADO[estadoActual];
  if (!next) return null;

  function advance() {
    startTransition(async () => {
      const result =
        next.estado === "publicada"
          ? await publicarSesion(sesionId)
          : await cambiarEstadoSesion(sesionId, next.estado as any);

      if (result.error) toast.error(result.error);
      else toast.success(next.estado === "publicada" ? "Notas publicadas" : "Estado actualizado");
    });
  }

  return (
    <Button
      size="sm"
      variant={next.estado === "publicada" ? "default" : "outline"}
      onClick={advance}
      disabled={pending}
    >
      {pending ? "Guardando..." : next.label}
    </Button>
  );
}
