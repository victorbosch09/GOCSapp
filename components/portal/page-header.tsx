import { cn } from "@/lib/utils";

/**
 * Cabecera de página de los dos portales.
 * Roja en el Portal del Operador, hueso en el Panel de Mando: el color dice
 * en qué lado estás.
 */
export function PageHeader({
  title,
  description,
  area = "portal",
  back,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  area?: "portal" | "mando";
  back?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "-mx-4 -mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 rounded-b-3xl px-5 py-6 lg:mx-0 lg:mt-0 lg:rounded-[1.25rem] lg:px-8 lg:py-7",
        area === "mando" ? "sup-hueso" : "sup-rojo",
        className
      )}
    >
      <div className="min-w-0">
        {back}
        <h1 className="text-[3.3rem] text-balance lg:text-[4.2rem]">{title}</h1>
        {description && <div className="mt-2 max-w-[66ch] text-sm text-muted-foreground">{description}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}
