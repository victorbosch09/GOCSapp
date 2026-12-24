import type { Metadata } from "next";
import { PageHeader } from "@/components/portal/page-header";
import { getFullCatalog } from "@/lib/data/catalog";
import { getRanks } from "@/lib/data/admin";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CatalogEditor } from "@/components/admin/catalog-editor";

export const metadata: Metadata = { title: "Catálogo — Mando G.O.C.S." };

export default async function AdminCatalogoPage() {
  const [catalog, ranks] = await Promise.all([getFullCatalog(), getRanks()]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader area="mando" title="Catálogo de tienda" description="Los cambios se reflejan en vivo en la tienda de todos los soldados conectados. Las imágenes se recortan automáticamente a 512×512 PNG con fondo transparente." />
      <Card>
        <CardHeader>
          <CardTitle>Precio, stock, imagen y rango mínimo</CardTitle>
          <CardDescription>Click en el cuadro de imagen para subir una nueva.</CardDescription>
        </CardHeader>
        <CardContent>
          <CatalogEditor data={catalog} ranks={ranks} customSections={catalog.customSections} />
        </CardContent>
      </Card>
    </div>
  );
}
