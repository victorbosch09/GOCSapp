import Image from "next/image";
import { logout } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { FounderClaimCard } from "@/components/dashboard/founder-claim-card";
import "@/app/portal.css";

export function PendingApprovalScreen({
  callsign,
  showFounderClaim,
}: {
  callsign: string;
  showFounderClaim: boolean;
}) {
  return (
    <div className="portal grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      <div className="relative min-h-60 lg:min-h-screen">
        <Image src="/img/observador.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
      <main className="flex flex-col items-start justify-center gap-6 px-6 py-10 lg:px-16">
        <Image src="/img/parche.png" alt="G.O.C.S." width={88} height={88} className="size-22 object-contain" />
        <div className="max-w-md">
          <h1 className="text-[3.6rem] lg:text-[4.6rem]">Proceso de admisión en curso</h1>
          <p className="mt-4 text-muted-foreground">
            {callsign}, tu postulación al G.O.C.S. está en revisión. La plana de mando debe aprobar
            tu ingreso antes de que puedas acceder al portal de operaciones.
          </p>
        </div>
        {showFounderClaim && (
          <div className="w-full max-w-md">
            <FounderClaimCard />
          </div>
        )}
        <form action={logout}>
          <Button type="submit" variant="outline">Cerrar sesión</Button>
        </form>
      </main>
    </div>
  );
}
