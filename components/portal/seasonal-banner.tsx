/**
 * Decoración de temporada. Vive aquí sola para poder apagarla en un lugar:
 * cuando pasen las fiestas, pon SEASON_ACTIVE en false.
 */
const SEASON_ACTIVE: boolean = true;

export function SeasonalBanner() {
  if (!SEASON_ACTIVE) return null;
  return (
    <div className="mb-6 flex items-center gap-3 rounded-2xl max-lg:-mx-4 max-lg:-mt-4 max-lg:mb-4 max-lg:rounded-none bg-card px-5 py-3 print:hidden">
      <span className="shrink-0 text-2xl" aria-hidden="true">🎄</span>
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="text-xs font-semibold text-amber-400">Navidad 2026</span>
        <span className="text-sm font-medium">¡Felices fiestas, operador! El cuartel está de fiesta.</span>
      </div>
      <span className="ml-auto shrink-0 text-2xl" aria-hidden="true">🎁</span>
    </div>
  );
}

export function SeasonalTag() {
  if (!SEASON_ACTIVE) return null;
  return <p className="px-3 py-2 text-xs font-medium text-amber-400">🎄 Navidad 2026. Felices fiestas</p>;
}
