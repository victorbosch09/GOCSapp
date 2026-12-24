"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { purchaseItem, subscribeInsurance, unsubscribeInsurance } from "@/lib/actions/shop";
import { useNow } from "@/lib/hooks/use-now";
import { formatCredits } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table as UITable, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CatalogItem, Vehicle, RecurringExpense } from "@/types/database";

type InsuranceItem = RecurringExpense & { subscribed: boolean };

const NEW_ITEM_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const LOW_STOCK_THRESHOLD = 2;

type Table = "weapons" | "equipment" | "accessories" | "vehicles";

const TABS: { table: Table; label: string }[] = [
  { table: "weapons", label: "Armamento" },
  { table: "equipment", label: "Equipamiento" },
  { table: "accessories", label: "Accesorios" },
  { table: "vehicles", label: "Vehículos" },
];

function groupByCategory<T extends { category: string }>(items: T[]) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const list = groups.get(item.category) ?? [];
    list.push(item);
    groups.set(item.category, list);
  }
  return Array.from(groups.entries());
}

export function CatalogTabs({
  initial,
  balance,
  canBuy,
  myRankSortOrder,
  ownedLicenseKeys,
  insurance,
}: {
  initial: Record<Table, (CatalogItem | Vehicle)[]>;
  balance: number;
  canBuy: boolean;
  myRankSortOrder: number;
  ownedLicenseKeys: Set<string>;
  insurance: InsuranceItem[];
}) {
  const [data, setData] = useState(initial);
  const [insuranceItems, setInsuranceItems] = useState(insurance);
  const [search, setSearch] = useState("");
  const [hideOutOfStock, setHideOutOfStock] = useState(false);
  const [subcategoryFilter, setSubcategoryFilter] = useState<string | null>(null);
  const [compareItems, setCompareItems] = useState<{ item: CatalogItem | Vehicle; table: Table }[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  function toggleCompare(item: CatalogItem | Vehicle, table: Table) {
    setCompareItems((prev) => {
      const exists = prev.some((c) => c.item.id === item.id);
      if (exists) return prev.filter((c) => c.item.id !== item.id);
      if (prev.length > 0 && prev[0].table !== table) {
        toast.error("Solo puedes comparar ítems de la misma categoría.");
        return prev;
      }
      if (prev.length >= 3) {
        toast.error("Máximo 3 ítems para comparar.");
        return prev;
      }
      return [...prev, { item, table }];
    });
  }

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("catalog-changes");

    for (const { table } of TABS) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        (payload) => {
          setData((prev) => {
            const list = [...prev[table]];
            if (payload.eventType === "DELETE") {
              const idx = list.findIndex((i) => i.id === (payload.old as { id: string }).id);
              if (idx >= 0) list.splice(idx, 1);
            } else {
              const row = payload.new as CatalogItem | Vehicle;
              const idx = list.findIndex((i) => i.id === row.id);
              if (idx >= 0) list[idx] = row;
              else list.push(row);
            }
            return { ...prev, [table]: list };
          });
        }
      );
    }

    channel.subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const q = search.trim().toLowerCase();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Buscar ítem"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 max-w-xs"
        />
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <Checkbox checked={hideOutOfStock} onCheckedChange={(v) => setHideOutOfStock(v === true)} />
          Ocultar sin stock
        </label>
      </div>
      <Tabs defaultValue="weapons">
        <TabsList>
          {TABS.map((t) => (
            <TabsTrigger key={t.table} value={t.table}>
              {t.label}
            </TabsTrigger>
          ))}
          <TabsTrigger value="seguros">Seguros</TabsTrigger>
        </TabsList>
        {TABS.map(({ table }) => {
          const preFilter = data[table].filter(
            (item) =>
              (!q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)) &&
              (!hideOutOfStock || item.stock > 0)
          );
          const subcats = Array.from(new Set(preFilter.map((i) => (i as CatalogItem).subcategory).filter(Boolean) as string[])).sort();
          const visible = subcategoryFilter && subcats.includes(subcategoryFilter)
            ? preFilter.filter((i) => (i as CatalogItem).subcategory === subcategoryFilter)
            : preFilter;
          return (
            <TabsContent key={table} value={table} className="flex flex-col gap-6">
              {subcats.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSubcategoryFilter(null)}
                    className={`min-h-9 rounded-full px-3.5 py-1 text-sm border transition-colors ${!subcategoryFilter ? "border-foreground bg-foreground text-background" : "border-border/60 text-muted-foreground hover:border-foreground/40"}`}
                  >
                    Todo
                  </button>
                  {subcats.map((sc) => (
                    <button
                      key={sc}
                      onClick={() => setSubcategoryFilter(sc === subcategoryFilter ? null : sc)}
                      className={`min-h-9 rounded-full px-3.5 py-1 text-sm border transition-colors ${subcategoryFilter === sc ? "border-foreground bg-foreground text-background" : "border-border/60 text-muted-foreground hover:border-foreground/40"}`}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              )}
              {visible.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {data[table].length === 0 ? "Sin ítems cargados todavía." : "Nada coincide con el filtro."}
                </p>
              ) : (
                groupByCategory(visible).map(([category, items]) => (
                  <div key={category}>
                    <h3 className="font-heading mb-3 text-lg">{category}</h3>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {items.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          table={table}
                          balance={balance}
                          canBuy={canBuy}
                          myRankSortOrder={myRankSortOrder}
                          ownedLicenseKeys={ownedLicenseKeys}
                          comparing={compareItems.some((c) => c.item.id === item.id)}
                          onToggleCompare={() => toggleCompare(item, table)}
                        />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </TabsContent>
          );
        })}

        <TabsContent value="seguros" className="flex flex-col gap-4">
          <p className="text-xs text-muted-foreground">
            Seguros opcionales: el costo se descuenta de tus créditos personales.
          </p>
          {insuranceItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay seguros disponibles.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {insuranceItems.map((ins) => (
                <InsuranceCard
                  key={ins.id}
                  item={ins}
                  balance={balance}
                  canBuy={canBuy}
                  onSubscribeChange={(newState) =>
                    setInsuranceItems((prev) =>
                      prev.map((i) => (i.id === ins.id ? { ...i, subscribed: newState } : i))
                    )
                  }
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {compareItems.length > 0 && (
        <div className="fixed bottom-24 lg:bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border/60 bg-popover px-4 py-2 shadow-lg">
          <span className="text-sm text-muted-foreground">{compareItems.length} seleccionado{compareItems.length === 1 ? "" : "s"}</span>
          <Button size="sm" disabled={compareItems.length < 2} onClick={() => setCompareOpen(true)}>
            Comparar
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setCompareItems([])}>
            Limpiar
          </Button>
        </div>
      )}

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Comparar ítems</DialogTitle>
          </DialogHeader>
          <div className="overflow-x-auto">
            <UITable>
              <TableHeader>
                <TableRow>
                  <TableHead>Campo</TableHead>
                  {compareItems.map((c) => (
                    <TableHead key={c.item.id}>{c.item.name}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="text-muted-foreground">Categoría</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>{c.item.category}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Precio</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id} className="font-medium">
                      {formatCredits(c.item.price)}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Capacidad</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>
                      {"capacity" in c.item && c.item.capacity ? c.item.capacity : "—"}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Cargador estándar</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>
                      {"mag_price_standard" in c.item && c.item.mag_price_standard
                        ? formatCredits(c.item.mag_price_standard)
                        : "—"}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Cargador especial</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>
                      {"mag_price_special" in c.item && c.item.mag_price_special
                        ? formatCredits(c.item.mag_price_special)
                        : "—"}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Rango mínimo</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>
                      {"min_rank_sort_order" in c.item && c.item.min_rank_sort_order != null
                        ? `Nivel ${c.item.min_rank_sort_order}`
                        : "Ninguno"}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="text-muted-foreground">Stock</TableCell>
                  {compareItems.map((c) => (
                    <TableCell key={c.item.id}>{c.item.stock}</TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </UITable>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const LICENSE_LABELS: Record<string, string> = {
  ropa: "Licencia de Ropa",
  accesorios: "Licencia de Accesorios",
  accesorios_ropa: "Licencia de Accesorios de Ropa",
};

function ItemCard({
  item,
  table,
  balance,
  canBuy,
  myRankSortOrder,
  ownedLicenseKeys,
  comparing,
  onToggleCompare,
}: {
  item: CatalogItem | Vehicle;
  table: Table;
  balance: number;
  canBuy: boolean;
  myRankSortOrder: number;
  ownedLicenseKeys: Set<string>;
  comparing: boolean;
  onToggleCompare: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const magStd = "mag_price_standard" in item ? item.mag_price_standard : null;
  const magSpecial = "mag_price_special" in item ? item.mag_price_special : null;
  const capacity = "capacity" in item ? item.capacity : null;
  const minRank = "min_rank_sort_order" in item ? item.min_rank_sort_order : null;

  const affordable = balance >= item.price;
  const rankOk = minRank == null || myRankSortOrder >= minRank;
  const inStock = item.stock > 0;
  const lowStock = inStock && item.stock <= LOW_STOCK_THRESHOLD;
  const now = useNow();
  const isNew = now - new Date(item.created_at).getTime() < NEW_ITEM_WINDOW_MS;

  const licenseOk = true; // licence gate temporarily disabled per command order

  const disabled = pending || !canBuy || !inStock || !affordable || !rankOk;

  function handleBuy() {
    startTransition(async () => {
      const result = await purchaseItem(table, item.id);
      if (result?.error) {
        toast.error(result.error);
      } else {
        toast.success(`Comprado: ${item.name}`);
      }
    });
  }

  return (
    <Card className="overflow-hidden">
      {item.image_url ? (
        <div className="relative aspect-[16/9] w-full bg-secondary">
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-3"
            unoptimized
          />
        </div>
      ) : (
        <div className="flex aspect-[16/9] w-full items-center justify-center bg-secondary text-sm text-muted-foreground">
          Sin imagen
        </div>
      )}
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <CardTitle className="text-base! leading-snug! font-semibold! font-sans!">{item.name}</CardTitle>
            {isNew && (
              <Badge className="bg-emerald-500/15 text-emerald-400 shrink-0" variant="secondary">
                Nuevo
              </Badge>
            )}
          </div>
          <Badge
            variant={inStock ? "secondary" : "outline"}
            className={`shrink-0 ${lowStock ? "bg-amber-500/15 text-amber-400" : ""}`}
          >
            {inStock ? (lowStock ? `Últimas unidades (${item.stock})` : `Disponible (${item.stock})`) : "Sin stock"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="font-heading text-2xl tabular-nums">{formatCredits(item.price)}</p>
        {capacity && <p className="text-xs text-muted-foreground">{capacity}</p>}
        {(magStd || magSpecial) && (
          <p className="text-xs text-muted-foreground">
            Cargador: {magStd ? formatCredits(magStd) : "—"} · Especial:{" "}
            {magSpecial ? formatCredits(magSpecial) : "—"}
          </p>
        )}
        {item.notes && <p className="text-xs text-muted-foreground">{item.notes}</p>}
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <Checkbox checked={comparing} onCheckedChange={onToggleCompare} />
          Comparar
        </label>
        {!rankOk && (
          <p className="text-xs text-destructive">Requiere un rango más alto para comprar.</p>
        )}
        <Button
          size="sm"
          className={
            inStock && affordable && canBuy && rankOk
              ? "mt-2 bg-primary text-white hover:bg-primary/85"
              : "mt-2"
          }
          disabled={disabled}
          onClick={handleBuy}
          title={
            !inStock
              ? "Sin stock disponible"
              : !affordable
                ? "Saldo insuficiente"
                : !rankOk
                  ? "Rango insuficiente"
                  : undefined
          }
        >
          {pending
            ? "Comprando..."
            : !inStock
              ? "Sin stock"
              : !rankOk
                ? "Rango insuficiente"
                : "Comprar"}
        </Button>
      </CardContent>
    </Card>
  );
}

function InsuranceCard({
  item,
  balance,
  canBuy,
  onSubscribeChange,
}: {
  item: InsuranceItem;
  balance: number;
  canBuy: boolean;
  onSubscribeChange: (subscribed: boolean) => void;
}) {
  const [pending, startTransition] = useTransition();

  function handleSubscribe() {
    startTransition(async () => {
      const result = await subscribeInsurance(item.id);
      if (result?.error) toast.error(result.error);
      else {
        toast.success(`Suscripto a ${item.name}`);
        onSubscribeChange(true);
      }
    });
  }

  function handleUnsubscribe() {
    startTransition(async () => {
      const result = await unsubscribeInsurance(item.id);
      if (result?.error) toast.error(result.error);
      else {
        toast.success(`Te diste de baja de ${item.name}`);
        onSubscribeChange(false);
      }
    });
  }

  const affordable = balance >= item.base_amount;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base! leading-snug! font-semibold! font-sans!">{item.name}</CardTitle>
          {item.subscribed && (
            <Badge className="bg-emerald-500/15 text-emerald-400 shrink-0" variant="secondary">
              Activo
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <p className="font-heading text-2xl tabular-nums">
          {item.base_amount > 0 ? formatCredits(item.base_amount) : "Gratis"}
          <span className="ml-1 text-xs font-normal text-muted-foreground">
            /{item.frequency === "weekly" ? "semana" : "mes"}
          </span>
        </p>
        {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
        {item.subscribed ? (
          <Button size="sm" variant="outline" disabled={pending} onClick={handleUnsubscribe} className="mt-2">
            {pending ? "Procesando..." : "Cancelar suscripción"}
          </Button>
        ) : (
          <Button
            size="sm"
            disabled={pending || !canBuy || (!affordable && item.base_amount > 0)}
            onClick={handleSubscribe}
            className={canBuy && (affordable || item.base_amount === 0) ? "mt-2 bg-primary text-white hover:bg-primary/85" : "mt-2"}
            title={!affordable && item.base_amount > 0 ? "Saldo insuficiente" : undefined}
          >
            {pending ? "Procesando..." : !affordable && item.base_amount > 0 ? "Saldo insuficiente" : "Suscribirse"}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
