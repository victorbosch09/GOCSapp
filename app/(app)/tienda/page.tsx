import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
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
      <PageHeader title="Tienda" description="Armamento, equipamiento y vehículos del clan.">
        <div className="lg:text-right">
          <p className="stat-number text-[3.6rem]! tabular-nums lg:text-[4.2rem]!">{formatCredits(profile.cached_balance)}</p>
          <p className="mt-1.5 text-sm text-muted-foreground">Tu saldo</p>
        </div>
      </PageHeader>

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
