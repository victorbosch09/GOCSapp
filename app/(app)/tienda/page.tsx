import type { Metadata } from "next";
import { getCurrentProfile } from "@/lib/data/profile";
import { getFullCatalog, getInsuranceCatalog } from "@/lib/data/catalog";
import { getOwnInventory } from "@/lib/data/dashboard";
import { formatCredits } from "@/lib/format";
import { CatalogTabs } from "@/components/shop/catalog-tabs";

export const metadata: Metadata = { title: "Tienda — G.O.C.S." };

export default async function TiendaPage() {
  const profile = await getCurrentProfile();

  const [catalog, inventory, insurance] = await Promise.all([
    getFullCatalog(),
    getOwnInventory(),
    getInsuranceCatalog(profile.id),
  ]);

  // Build a set of license keys the soldier owns.
  // License items are in category 'Licencias'; their name encodes the key they grant.
  const LICENSE_KEY_WORDS: Array<{ key: string; word: string }> = [
    { key: "ropa", word: "ropa" },
    { key: "accesorios_ropa", word: "accesorios de ropa" },
    { key: "accesorios", word: "accesorios" },
  ];
  const ownedLicenseKeys = new Set<string>();
  for (const item of inventory.filter((i) => i.item_category === "Licencias")) {
    const nameLower = (item.item_name ?? "").toLowerCase();
    for (const { key, word } of LICENSE_KEY_WORDS) {
      if (nameLower.includes(word)) { ownedLicenseKeys.add(key); break; }
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        className="relative overflow-hidden rounded-xl border border-white/8 p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ background: "linear-gradient(135deg, oklch(0.14 0.03 160), oklch(0.12 0.025 160) 55%, oklch(0.55 0.18 25 / 15%) 100%)" }}
      >
        {/* Festive glow blobs */}
        <div className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full bg-red-600/15 blur-3xl" />
        <div className="pointer-events-none absolute top-6 right-24 h-20 w-20 rounded-full bg-emerald-500/10 blur-2xl" />
        {/* Snowflakes (CSS-only, decorative) */}
        <div className="pointer-events-none absolute top-3 right-10 text-white/15 text-xl select-none">❄</div>
        <div className="pointer-events-none absolute bottom-3 right-28 text-white/10 text-sm select-none">❄</div>
        <div className="pointer-events-none absolute top-5 right-40 text-white/8 text-xs select-none">❄</div>
        <div className="relative">
          <p className="text-[10px] uppercase tracking-widest text-emerald-400 mb-1">G.O.C.S. · Arsenal · Navidad 2026</p>
          <h1 className="font-heading text-3xl">Tienda</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Armamento, equipamiento y vehículos del clan.</p>
        </div>
        <div className="relative flex flex-col sm:items-end gap-0.5">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Tu saldo</p>
          <p className="font-heading text-3xl text-gocs-red tabular-nums">{formatCredits(profile.cached_balance)}</p>
        </div>
      </div>

      <CatalogTabs
        initial={catalog}
        balance={profile.cached_balance}
        canBuy={profile.approved}
        myRankSortOrder={profile.rank?.sort_order ?? -1}
        ownedLicenseKeys={ownedLicenseKeys}
        insurance={insurance}
      />
    </div>
  );
}
