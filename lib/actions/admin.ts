"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { requireCommandStaff } from "@/lib/data/profile";
import { createAdminClient } from "@/lib/supabase/admin";
import { postToDiscord } from "@/lib/discord";
import { sendPushToAll, sendPushToSquad, sendPushToUser } from "@/lib/push";
import { formatDateTime } from "@/lib/format";
import type { EventType, NotificationTarget, SanctionSeverity, TransactionType } from "@/types/database";

type ActionResult = { error?: string; success?: true };

const CATALOG_TABLES = ["weapons", "equipment", "accessories", "vehicles"] as const;
type CatalogTable = (typeof CATALOG_TABLES)[number];

/** Registra una acción sensible en el log de auditoría (solo lectura para mando). */
async function logAudit(
  actorId: string,
  action: string,
  targetProfileId: string | null,
  detail: string
) {
  const admin = createAdminClient();
  await admin.from("admin_audit_log").insert({
    actor_id: actorId,
    action,
    target_profile_id: targetProfileId,
    detail,
  });
}

// ============================================================
// ADMISIÓN / ROSTER
// ============================================================
export async function approveProfile(profileId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ approved: true }).eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  return { success: true };
}

export async function approveAllPending(): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const { data: pending } = await admin.from("profiles").select("id").eq("approved", false);
  const ids = (pending ?? []).map((p) => p.id);
  if (ids.length === 0) return { success: true, count: 0 };

  const { error } = await admin.from("profiles").update({ approved: true }).in("id", ids);
  if (error) return { error: error.message };
  await logAudit(staff.id, "bulk_approve", null, `${ids.length} operadores aprobados en lote`);
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  return { success: true, count: ids.length };
}

export async function updateProfileRank(profileId: string, rankId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("profiles").update({ rank_id: rankId }).eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateCallsign(profileId: string, callsign: string): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const trimmed = callsign.trim();
  if (trimmed.length < 2 || trimmed.length > 40) {
    return { error: "El callsign debe tener entre 2 y 40 caracteres." };
  }
  const admin = createAdminClient();
  const { data: before } = await admin.from("profiles").select("callsign").eq("id", profileId).single();
  const { error } = await admin.from("profiles").update({ callsign: trimmed }).eq("id", profileId);
  if (error) return { error: error.message };
  await logAudit(staff.id, "rename_callsign", profileId, `${before?.callsign ?? "?"} → ${trimmed}`);
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateProfileSquad(profileId: string, squad: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ squad: squad || null })
    .eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  return { success: true };
}

/** Otorga o revoca acceso al panel de mando sobre otro perfil. */
export async function setCommandStaff(profileId: string, isStaff: boolean): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (profileId === staff.id && !isStaff) {
    return { error: "No podés quitarte mando a vos mismo." };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ is_command_staff: isStaff })
    .eq("id", profileId);
  if (error) return { error: error.message };
  await logAudit(staff.id, isStaff ? "grant_command_staff" : "revoke_command_staff", profileId, "");
  revalidatePath("/admin/soldados");
  return { success: true };
}

/** Otorga o revoca el rol liviano de instructor (solo /entrenamiento). */
export async function setInstructor(profileId: string, isInstructor: boolean): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin
    .from("profiles")
    .update({ is_instructor: isInstructor })
    .eq("id", profileId);
  if (error) return { error: error.message };
  revalidatePath("/admin/soldados");
  return { success: true };
}

export async function manualAdjustment(
  profileId: string,
  amount: number,
  notes: string
): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!amount) return { error: "El monto no puede ser cero." };
  const admin = createAdminClient();
  const { error } = await admin.from("transactions").insert({
    profile_id: profileId,
    type: "Ajuste Manual",
    detail: "Ajuste manual",
    amount,
    notes,
    created_by: staff.id,
  });
  if (error) return { error: error.message };
  await logAudit(staff.id, "manual_adjustment", profileId, `${amount} cr — ${notes || "sin nota"}`);
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true };
}

// ============================================================
// LIBRO DE MOVIMIENTOS — edición/borrado completo (corrección de errores)
// ============================================================
export async function updateTransaction(
  transactionId: string,
  patch: { amount?: number; type?: TransactionType; detail?: string | null; notes?: string | null }
): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const { data: before } = await admin
    .from("transactions")
    .select("profile_id, amount, type")
    .eq("id", transactionId)
    .single();
  const { error } = await admin.from("transactions").update(patch).eq("id", transactionId);
  if (error) return { error: error.message };
  await logAudit(
    staff.id,
    "edit_transaction",
    before?.profile_id ?? null,
    `${before?.type} ${before?.amount} → ${JSON.stringify(patch)}`
  );
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function listTransactions(profileId: string) {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("transactions")
    .select("*")
    .eq("profile_id", profileId)
    .order("created_at", { ascending: false })
    .limit(100);
  return data ?? [];
}

/** Inventario de OTRO operador — para mando. Nunca usar esto para "mi inventario". */
export async function listInventory(profileId: string) {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data } = await admin
    .from("inventory")
    .select("*")
    .eq("profile_id", profileId)
    .order("acquired_at", { ascending: false });
  return data ?? [];
}

export async function deleteTransaction(transactionId: string): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const { data: before } = await admin
    .from("transactions")
    .select("profile_id, amount, type, detail")
    .eq("id", transactionId)
    .single();
  const { error } = await admin.from("transactions").delete().eq("id", transactionId);
  if (error) return { error: error.message };
  await logAudit(
    staff.id,
    "delete_transaction",
    before?.profile_id ?? null,
    `${before?.type} ${before?.amount} (${before?.detail ?? ""})`
  );
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true };
}

// ============================================================
// RANGOS — crear, editar sueldo/descripción/requisito (no se permite borrar:
// romper la referencia de un rango en uso dejaría soldados sin rango)
// ============================================================
export async function createRank(data: {
  name: string;
  abbreviation: string;
  weekly_wage: number;
  description?: string;
  promotion_requirement?: string;
  sort_order: number;
}): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("ranks").insert({
    name: data.name.trim(),
    abbreviation: data.abbreviation.trim().toUpperCase(),
    weekly_wage: data.weekly_wage,
    description: data.description?.trim() || null,
    promotion_requirement: data.promotion_requirement?.trim() || null,
    sort_order: data.sort_order,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/rangos");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateRank(
  rankId: string,
  patch: {
    name?: string;
    abbreviation?: string;
    weekly_wage?: number;
    bonus_multiplier?: number;
    description?: string | null;
    promotion_requirement?: string | null;
    requirements_json?: Record<string, unknown> | null;
  }
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("ranks").update(patch).eq("id", rankId);
  if (error) return { error: error.message };
  revalidatePath("/admin/rangos");
  revalidatePath("/dashboard");
  revalidatePath("/perfil");
  return { success: true };
}

export async function reorderRanks(
  ordered: { id: string; sort_order: number }[]
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const updates = ordered.map(({ id, sort_order }) =>
    admin.from("ranks").update({ sort_order }).eq("id", id)
  );
  const results = await Promise.all(updates);
  const failed = results.find((r) => r.error);
  if (failed?.error) return { error: failed.error.message };
  revalidatePath("/admin/rangos");
  revalidatePath("/dashboard");
  revalidatePath("/perfil");
  return { success: true };
}

/** Borra completamente la cuenta de un operador (para bajas del clan). */
export async function deleteProfile(profileId: string): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (profileId === staff.id) {
    return { error: "No podés borrar tu propia cuenta desde acá." };
  }
  const admin = createAdminClient();
  const { data: target } = await admin.from("profiles").select("callsign").eq("id", profileId).single();
  const { error } = await admin.auth.admin.deleteUser(profileId);
  if (error) return { error: error.message };
  await logAudit(staff.id, "delete_profile", null, target?.callsign ?? profileId);
  revalidatePath("/admin/soldados");
  revalidatePath("/equipo");
  return { success: true };
}

// ============================================================
// CATÁLOGO
// ============================================================
export async function updateCatalogItem(
  table: CatalogTable,
  id: string,
  patch: {
    price?: number;
    stock?: number;
    notes?: string | null;
    min_rank_sort_order?: number | null;
    image_url?: string | null;
    requires_license_key?: string | null;
    subcategory?: string | null;
  }
): Promise<ActionResult> {
  await requireCommandStaff();
  if (!CATALOG_TABLES.includes(table)) return { error: "Categoría inválida." };
  if (patch.stock !== undefined && (!Number.isInteger(patch.stock) || patch.stock < 0)) {
    return { error: "El stock tiene que ser un número entero mayor o igual a 0." };
  }
  const admin = createAdminClient();
  const { error } = await admin.from(table).update(patch as never).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  revalidatePath("/tienda");
  return { success: true };
}

export async function createCatalogItem(
  table: CatalogTable,
  input: {
    category: string;
    name: string;
    price: number;
    magPriceStandard: number | null;
    magPriceSpecial: number | null;
    capacity: string | null;
    notes: string | null;
  }
): Promise<ActionResult> {
  await requireCommandStaff();
  if (!CATALOG_TABLES.includes(table)) return { error: "Categoría inválida." };
  if (!input.category.trim() || !input.name.trim()) {
    return { error: "Categoría y nombre son obligatorios." };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { error: "Precio inválido." };
  }

  const admin = createAdminClient();
  const row: Record<string, unknown> = {
    category: input.category,
    name: input.name,
    price: input.price,
    stock: 0,
    notes: input.notes,
  };
  if (table !== "vehicles") {
    row.mag_price_standard = input.magPriceStandard;
    row.mag_price_special = input.magPriceSpecial;
    row.capacity = input.capacity;
  }

  const { error } = await admin.from(table).insert(row);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  revalidatePath("/tienda");
  return { success: true };
}

export async function duplicateCatalogItem(table: CatalogTable, id: string): Promise<ActionResult> {
  await requireCommandStaff();
  if (!CATALOG_TABLES.includes(table)) return { error: "Categoría inválida." };
  const admin = createAdminClient();
  const { data: source, error: fetchError } = await admin.from(table).select("*").eq("id", id).single();
  if (fetchError || !source) return { error: fetchError?.message ?? "Ítem no encontrado." };

  const clone: Record<string, unknown> = { ...source };
  delete clone.id;
  delete clone.created_at;
  clone.name = `${source.name} (copia)`;
  clone.stock = 0;

  const { error } = await admin.from(table).insert(clone);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  revalidatePath("/tienda");
  return { success: true };
}

export async function deleteCatalogItem(table: CatalogTable, id: string): Promise<ActionResult> {
  await requireCommandStaff();
  if (!CATALOG_TABLES.includes(table)) return { error: "Categoría inválida." };
  const admin = createAdminClient();
  const { error } = await admin.from(table).delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  revalidatePath("/tienda");
  return { success: true };
}

/**
 * Sube la imagen de preview de un ítem del catálogo a Storage (bucket
 * público de solo-lectura) y guarda la URL en image_url. El archivo ya
 * llega redimensionado a un PNG rectangular (16:9) desde el cliente (canvas).
 */
export async function uploadItemImage(formData: FormData): Promise<ActionResult> {
  await requireCommandStaff();
  const table = formData.get("table") as CatalogTable;
  const itemId = formData.get("itemId") as string;
  const file = formData.get("file") as File | null;

  if (!CATALOG_TABLES.includes(table)) return { error: "Categoría inválida." };
  if (!file) return { error: "Falta el archivo." };
  if (file.type !== "image/png") return { error: "La imagen debe ser PNG." };
  if (file.size > 2 * 1024 * 1024) return { error: "La imagen no puede superar 2MB." };

  const admin = createAdminClient();
  const path = `${table}/${itemId}-${Date.now()}.png`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadError } = await admin.storage
    .from("item-images")
    .upload(path, buffer, { contentType: "image/png", upsert: true });
  if (uploadError) return { error: uploadError.message };

  const {
    data: { publicUrl },
  } = admin.storage.from("item-images").getPublicUrl(path);

  const { error } = await admin.from(table).update({ image_url: publicUrl }).eq("id", itemId);
  if (error) return { error: error.message };

  revalidatePath("/admin/catalogo");
  revalidatePath("/tienda");
  return { success: true };
}

// ============================================================
// CONTRATOS
// ============================================================
export async function logContract(input: {
  profileIds: string[];
  riskLevel: number | null;
  bonusLabels: string[];
  notes: string;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un soldado." };

  const admin = createAdminClient();
  const { data: bonusTypes } = await admin
    .from("contract_bonus_types")
    .select("label, amount")
    .in("label", input.bonusLabels.length > 0 ? input.bonusLabels : [""]);

  const baseTotal = (bonusTypes ?? []).reduce((sum, b) => sum + b.amount, 0);
  if (baseTotal <= 0) return { error: "Seleccioná al menos un bono con monto." };

  // El nivel de riesgo aplica como multiplicador sobre el total de bonos
  // (ej: nivel 3 = 15% → total * 1.15), según los porcentajes documentados
  // del clan.
  let total = baseTotal;
  if (input.riskLevel != null) {
    const { data: riskRow } = await admin
      .from("contract_risk_levels")
      .select("percentage")
      .eq("level", input.riskLevel)
      .single();
    if (riskRow) {
      total = Math.round(baseTotal * (1 + Number(riskRow.percentage)));
    }
  }

  // Apply per-operator rank bonus_multiplier (Manual Económico 2026)
  const { data: operatorRanks } = await admin
    .from("profiles")
    .select("id, rank:ranks(bonus_multiplier)")
    .in("id", input.profileIds);

  const multiplierMap = new Map<string, number>();
  for (const op of operatorRanks ?? []) {
    const m = (op.rank as { bonus_multiplier?: number } | null)?.bonus_multiplier ?? 1.0;
    multiplierMap.set(op.id, m);
  }

  // Log contract per operator with individual multiplied amount
  const results = await Promise.all(
    input.profileIds.map((pid) => {
      const multiplier = multiplierMap.get(pid) ?? 1.0;
      const operatorTotal = Math.round(total * multiplier);
      return admin.rpc("log_contract", {
        p_profile_ids: [pid],
        p_risk_level: input.riskLevel,
        p_bonuses: input.bonusLabels,
        p_total_amount: operatorTotal,
        p_logged_by: staff.id,
        p_notes: input.notes || null,
      });
    })
  );

  const firstError = results.find((r) => r.error);
  if (firstError?.error) return { error: firstError.error.message };
  revalidatePath("/admin/soldados");
  revalidatePath("/admin/contratos");
  revalidatePath("/dashboard");
  revalidatePath("/perfil");
  // Revalidate each operator's admin portal
  for (const pid of input.profileIds) {
    revalidatePath(`/admin/soldados/${pid}`);
  }
  return { success: true };
}


export async function deleteContract(contractId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data: contract } = await admin
    .from("contracts")
    .select("transaction_id")
    .eq("id", contractId)
    .single();
  if (contract?.transaction_id) {
    await admin.from("transactions").delete().eq("id", contract.transaction_id);
  }
  const { error } = await admin.from("contracts").delete().eq("id", contractId);
  if (error) return { error: error.message };
  revalidatePath("/admin/contratos");
  revalidatePath("/dashboard");
  return { success: true };
}

// ============================================================
// NOTIFICACIONES
// ============================================================
export async function sendNotification(input: {
  title: string;
  body: string;
  targetType: NotificationTarget;
  targetId: string | null;
  pinned?: boolean;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!input.title.trim()) return { error: "El título es obligatorio." };
  if (input.targetType !== "all" && !input.targetId) {
    return { error: "Falta el destinatario (soldado o escuadra)." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("notifications").insert({
    title: input.title,
    body: input.body || null,
    target_type: input.targetType,
    target_id: input.targetType === "all" ? null : input.targetId,
    pinned: input.pinned ?? false,
    created_by: staff.id,
  });

  if (error) return { error: error.message };
  await postToDiscord(`📢 **${input.title}**${input.body ? `\n${input.body}` : ""}`, "notification");

  const pushPayload = { title: input.title, body: input.body || undefined, url: "/dashboard", tag: "anuncio" };
  if (input.targetType === "all") {
    sendPushToAll(pushPayload).catch(() => {});
  } else if (input.targetType === "squad" && input.targetId) {
    sendPushToSquad(input.targetId, pushPayload).catch(() => {});
  } else if (input.targetType === "profile" && input.targetId) {
    sendPushToUser(input.targetId, pushPayload).catch(() => {});
  }

  revalidatePath("/admin/notificaciones");
  revalidatePath("/equipo");
  return { success: true };
}

export async function deleteNotification(notificationId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("notifications").delete().eq("id", notificationId);
  if (error) return { error: error.message };
  revalidatePath("/admin/notificaciones");
  return { success: true };
}

// ============================================================
// RECOMPENSAS
// ============================================================
export async function awardReward(input: {
  profileId: string;
  title: string;
  description: string;
  amount: number | null;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!input.title.trim()) return { error: "El título es obligatorio." };

  const admin = createAdminClient();
  let transactionId: string | null = null;

  if (input.amount) {
    const { data: txn, error: txnError } = await admin
      .from("transactions")
      .insert({
        profile_id: input.profileId,
        type: "Ajuste Manual",
        detail: `Recompensa: ${input.title}`,
        amount: input.amount,
        notes: input.description || null,
        created_by: staff.id,
      })
      .select("id")
      .single();
    if (txnError) return { error: txnError.message };
    transactionId = txn.id;
  }

  const { error: rewardError } = await admin.from("rewards").insert({
    profile_id: input.profileId,
    title: input.title,
    description: input.description || null,
    amount: input.amount,
    awarded_by: staff.id,
    transaction_id: transactionId,
  });
  if (rewardError) return { error: rewardError.message };

  revalidatePath("/admin/recompensas");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateReward(
  rewardId: string,
  patch: { title?: string; description?: string | null }
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("rewards").update(patch).eq("id", rewardId);
  if (error) return { error: error.message };
  revalidatePath("/admin/recompensas");
  return { success: true };
}

export async function deleteReward(rewardId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data: reward } = await admin
    .from("rewards")
    .select("transaction_id")
    .eq("id", rewardId)
    .single();
  if (reward?.transaction_id) {
    await admin.from("transactions").delete().eq("id", reward.transaction_id);
  }
  const { error } = await admin.from("rewards").delete().eq("id", rewardId);
  if (error) return { error: error.message };
  revalidatePath("/admin/recompensas");
  revalidatePath("/dashboard");
  return { success: true };
}

// ============================================================
// SANCIONES
// ============================================================
export async function applySanction(input: {
  profileId: string;
  sanctionTypeId: string | null;
  severity: SanctionSeverity;
  description: string;
  amountDeducted: number | null;
  expiresAt: string | null;
  confiscateInventoryIds?: string[];
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  let transactionId: string | null = null;

  // Normalize to a positive magnitude up front: a user typing "-500" meaning
  // "deduct 500" (natural for a "descuento" field) used to silently skip
  // creating the transaction entirely — `-500 > 0` is false — while still
  // saving a misleading amount_deducted: -500 on the sanction, so the
  // balance never actually moved. Math.abs() here makes both signs behave
  // the same way: always a deduction.
  const amount = input.amountDeducted ? Math.abs(input.amountDeducted) : null;

  if (amount && amount > 0) {
    const { data: txn, error: txnError } = await admin
      .from("transactions")
      .insert({
        profile_id: input.profileId,
        type: "Descuento",
        detail: `Sanción (${input.severity})`,
        amount: -amount,
        notes: input.description || null,
        created_by: staff.id,
      })
      .select("id")
      .single();
    if (txnError) return { error: txnError.message };
    transactionId = txn.id;
  }

  let confiscatedItems: { id: string; name: string }[] | null = null;
  const confiscateIds = input.confiscateInventoryIds?.filter(Boolean) ?? [];
  if (confiscateIds.length > 0) {
    const { data: items, error: itemsError } = await admin
      .from("inventory")
      .select("id, item_name")
      .eq("profile_id", input.profileId)
      .in("id", confiscateIds);
    if (itemsError) return { error: itemsError.message };
    if (!items || items.length !== confiscateIds.length) {
      return { error: "Alguno de los ítems seleccionados ya no está en el inventario del soldado." };
    }
    confiscatedItems = items.map((i) => ({ id: i.id, name: i.item_name }));
    const { error: deleteError } = await admin.from("inventory").delete().in("id", confiscateIds);
    if (deleteError) return { error: deleteError.message };
  }

  const { error: sanctionError } = await admin.from("sanctions").insert({
    profile_id: input.profileId,
    sanction_type_id: input.sanctionTypeId,
    severity: input.severity,
    description: input.description || null,
    amount_deducted: amount,
    applied_by: staff.id,
    transaction_id: transactionId,
    expires_at: input.expiresAt,
    confiscated_items: confiscatedItems,
  });
  if (sanctionError) return { error: sanctionError.message };

  revalidatePath("/admin/sanciones");
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateSanction(
  sanctionId: string,
  patch: { severity?: SanctionSeverity; description?: string | null; expires_at?: string | null }
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("sanctions").update(patch).eq("id", sanctionId);
  if (error) return { error: error.message };
  revalidatePath("/admin/sanciones");
  return { success: true };
}

export async function deleteSanction(sanctionId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data: sanction } = await admin
    .from("sanctions")
    .select("transaction_id")
    .eq("id", sanctionId)
    .single();
  if (sanction?.transaction_id) {
    await admin.from("transactions").delete().eq("id", sanction.transaction_id);
  }
  const { error } = await admin.from("sanctions").delete().eq("id", sanctionId);
  if (error) return { error: error.message };
  revalidatePath("/admin/sanciones");
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function createSanctionType(input: {
  severity: SanctionSeverity;
  label: string;
  description: string;
}): Promise<ActionResult> {
  await requireCommandStaff();
  if (!input.label.trim()) return { error: "El nombre de la sanción es obligatorio." };

  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("sanction_types")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  const nextSort = (existing?.[0]?.sort_order ?? 0) + 1;

  const { error } = await admin.from("sanction_types").insert({
    severity: input.severity,
    label: input.label,
    description: input.description || null,
    sort_order: nextSort,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/sanciones");
  return { success: true };
}

// ============================================================
// TESORERÍA — presupuesto general del GOCS, separado del saldo individual
// ============================================================
export async function updateTreasurySettings(weeklyIncome: number): Promise<ActionResult> {
  await requireCommandStaff();
  if (!Number.isFinite(weeklyIncome) || weeklyIncome < 0) {
    return { error: "El ingreso semanal debe ser un número válido." };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("treasury")
    .update({ weekly_income: weeklyIncome, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) return { error: error.message };
  revalidatePath("/admin/tesoreria");
  return { success: true };
}

export async function recordTreasuryExpense(input: {
  type: "armamento" | "gastos_generales" | "ajuste";
  amount: number;
  detail: string;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!input.amount || input.amount === 0) return { error: "El monto no puede ser cero." };
  if (!input.detail.trim()) return { error: "Agregá un detalle del gasto." };

  const admin = createAdminClient();
  // Los gastos siempre se registran en negativo, sea cual sea el signo que
  // haya tipeado el usuario — un "gasto" nunca suma a la tesorería.
  const amount = -Math.abs(input.amount);
  const { error } = await admin.from("treasury_transactions").insert({
    type: input.type,
    amount,
    detail: input.detail,
    created_by: staff.id,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/tesoreria");
  return { success: true };
}

export async function recordTreasuryAdjustment(amount: number, detail: string): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!amount) return { error: "El monto no puede ser cero." };
  const admin = createAdminClient();
  const { error } = await admin.from("treasury_transactions").insert({
    type: "ajuste",
    amount,
    detail: detail || "Ajuste manual",
    created_by: staff.id,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/tesoreria");
  return { success: true };
}

// ============================================================
// NÓMINA SEMANAL
// ============================================================
export async function updatePayrollSettings(patch: {
  attendance_threshold: number;
  attendance_gating_enabled: boolean;
  auto_run_enabled: boolean;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (patch.attendance_threshold < 0 || patch.attendance_threshold > 1) {
    return { error: "El umbral debe estar entre 0 y 1 (ej: 0.5 = 50%)." };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("payroll_settings")
    .update({ ...patch, updated_by: staff.id, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) return { error: error.message };
  revalidatePath("/admin/nomina");
  return { success: true };
}

export async function updateIntegrationSettings(patch: {
  discord_webhook_url: string | null;
  notify_on_event: boolean;
  notify_on_notification: boolean;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (patch.discord_webhook_url && !patch.discord_webhook_url.startsWith("https://discord.com/api/webhooks/")) {
    return { error: "Eso no parece una URL de webhook de Discord válida." };
  }
  const admin = createAdminClient();
  const { error } = await admin
    .from("integration_settings")
    .update({ ...patch, updated_by: staff.id, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) return { error: error.message };
  revalidatePath("/admin/notificaciones");
  return { success: true };
}

export async function regenerateAttendanceWebhookSecret(): Promise<ActionResult & { secret?: string }> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const secret = randomBytes(24).toString("hex");
  const { error } = await admin
    .from("integration_settings")
    .update({ attendance_webhook_secret: secret, updated_by: staff.id, updated_at: new Date().toISOString() })
    .eq("id", true);
  if (error) return { error: error.message };
  revalidatePath("/admin/notificaciones");
  return { success: true, secret };
}

export async function runPayrollNow(): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.rpc("run_weekly_payroll", { p_triggered_by: staff.id });
  if (error) return { error: error.message };
  revalidatePath("/admin/nomina");
  revalidatePath("/dashboard");
  return { success: true };
}

// ============================================================
// CALENDARIO
// ============================================================
export async function createEvent(input: {
  title: string;
  description: string;
  eventType: EventType;
  startAt: string;
  endAt: string | null;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (!input.title.trim() || !input.startAt) return { error: "Faltan datos del evento." };

  const admin = createAdminClient();
  const { error } = await admin.from("events").insert({
    title: input.title,
    description: input.description || null,
    event_type: input.eventType,
    start_at: new Date(input.startAt).toISOString(),
    end_at: input.endAt ? new Date(input.endAt).toISOString() : null,
    created_by: staff.id,
  });

  if (error) return { error: error.message };
  await postToDiscord(
    `📅 **Nuevo evento:** ${input.title} — ${formatDateTime(new Date(input.startAt).toISOString())}`,
    "event"
  );
  revalidatePath("/admin/calendario");
  revalidatePath("/calendario");
  return { success: true };
}

export async function updateEvent(
  eventId: string,
  input: {
    title: string;
    description: string;
    eventType: EventType;
    startAt: string;
    endAt: string | null;
  }
): Promise<ActionResult> {
  await requireCommandStaff();
  if (!input.title.trim() || !input.startAt) return { error: "Faltan datos del evento." };

  const admin = createAdminClient();
  const { error } = await admin
    .from("events")
    .update({
      title: input.title,
      description: input.description || null,
      event_type: input.eventType,
      start_at: new Date(input.startAt).toISOString(),
      end_at: input.endAt ? new Date(input.endAt).toISOString() : null,
    })
    .eq("id", eventId);

  if (error) return { error: error.message };
  revalidatePath("/admin/calendario");
  revalidatePath("/calendario");
  return { success: true };
}

export async function deleteEvent(eventId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("events").delete().eq("id", eventId);
  if (error) return { error: error.message };
  revalidatePath("/admin/calendario");
  revalidatePath("/calendario");
  return { success: true };
}

export async function addSkillEvaluation(input: {
  profileId: string;
  skillId: string;
  result: "aprobado" | "no_aprobado" | "en_progreso";
  notes?: string;
}): Promise<ActionResult> {
  const actor = await requireCommandStaff();
  const admin = createAdminClient();

  const { error } = await admin.from("skill_evaluations").insert({
    profile_id: input.profileId,
    skill_id: input.skillId,
    result: input.result,
    evaluated_by: actor.id,
    notes: input.notes || null,
    source: "instructor",
  });

  if (error) return { error: error.message };

  await logAudit(actor.id, "add_skill_evaluation", input.profileId,
    `Módulo/curso: ${input.skillId} → ${input.result}`);

  revalidatePath(`/admin/soldados/${input.profileId}`);
  revalidatePath("/perfil");
  return { success: true };
}

export async function removeSkillEvaluation(evaluationId: string, profileId: string): Promise<ActionResult> {
  const actor = await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("skill_evaluations").delete().eq("id", evaluationId);
  if (error) return { error: error.message };
  await logAudit(actor.id, "remove_skill_evaluation", profileId, `Eliminada evaluación ${evaluationId}`);
  revalidatePath(`/admin/soldados/${profileId}`);
  revalidatePath("/perfil");
  return { success: true };
}

// ============================================================
// OPERACIONES EN LOTE
// ============================================================

/** Asigna múltiples módulos/habilidades a múltiples operadores de una vez. */
export async function bulkAssignSkills(input: {
  profileIds: string[];
  skillIds: string[];
  result: "aprobado" | "en_progreso" | "no_aprobado";
  notes?: string;
}): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un operador." };
  if (input.skillIds.length === 0) return { error: "Seleccioná al menos un módulo o curso." };

  const admin = createAdminClient();
  const rows = input.profileIds.flatMap((pid) =>
    input.skillIds.map((sid) => ({
      profile_id: pid,
      skill_id: sid,
      result: input.result,
      source: "instructor" as const,
      notes: input.notes ?? null,
      evaluated_at: new Date().toISOString(),
    }))
  );

  const { error } = await admin.from("skill_evaluations").insert(rows);
  if (error) return { error: error.message };

  const count = input.profileIds.length * input.skillIds.length;
  await logAudit(
    staff.id,
    "bulk_assign_skills",
    null,
    `${input.skillIds.length} skill(s) → ${input.profileIds.length} operador(es) (${input.result})`
  );

  for (const pid of input.profileIds) {
    revalidatePath(`/admin/soldados/${pid}`);
  }
  revalidatePath("/perfil");
  return { success: true, count };
}

/** Asigna un módulo/habilidad a múltiples operadores de una vez. */
export async function bulkAssignSkill(input: {
  profileIds: string[];
  skillId: string;
  result: "aprobado" | "en_progreso" | "no_aprobado";
  notes?: string;
}): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un operador." };
  if (!input.skillId) return { error: "Seleccioná un módulo o curso." };

  const admin = createAdminClient();
  const { data: skill } = await admin.from("skills").select("name").eq("id", input.skillId).single();

  const rows = input.profileIds.map((pid) => ({
    profile_id: pid,
    skill_id: input.skillId,
    result: input.result,
    source: "instructor" as const,
    notes: input.notes ?? null,
    evaluated_at: new Date().toISOString(),
  }));

  const { error } = await admin.from("skill_evaluations").insert(rows);
  if (error) return { error: error.message };

  await logAudit(
    staff.id,
    "bulk_assign_skill",
    null,
    `${skill?.name ?? input.skillId} → ${input.result} · ${input.profileIds.length} operadores`
  );

  revalidatePath("/admin/soldados");
  revalidatePath("/admin/entrenamiento");
  revalidatePath("/perfil");
  return { success: true, count: input.profileIds.length };
}

/** Otorga un bono a múltiples operadores de una vez. */
export async function bulkAwardBonus(input: {
  profileIds: string[];
  amount: number;
  detail: string;
  notes?: string;
}): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un operador." };
  if (!input.amount || input.amount <= 0) return { error: "El monto debe ser mayor a cero." };
  if (!input.detail.trim()) return { error: "El detalle es obligatorio." };

  const admin = createAdminClient();
  const rows = input.profileIds.map((pid) => ({
    profile_id: pid,
    type: "Bono" as TransactionType,
    detail: input.detail,
    amount: input.amount,
    notes: input.notes ?? null,
    created_by: staff.id,
  }));

  const { error } = await admin.from("transactions").insert(rows);
  if (error) return { error: error.message };

  await logAudit(
    staff.id,
    "bulk_bonus",
    null,
    `${input.detail} · ${input.amount} cr · ${input.profileIds.length} operadores`
  );

  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true, count: input.profileIds.length };
}

/** Aplica una sanción económica a múltiples operadores de una vez. */
export async function bulkApplySanction(input: {
  profileIds: string[];
  severity: SanctionSeverity;
  description: string;
  amountDeducted: number | null;
}): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un operador." };
  if (!input.description.trim()) return { error: "La descripción es obligatoria." };

  const admin = createAdminClient();
  const amount = input.amountDeducted ? Math.abs(input.amountDeducted) : null;

  for (const pid of input.profileIds) {
    let transactionId: string | null = null;
    if (amount && amount > 0) {
      const { data: txn, error: txnErr } = await admin
        .from("transactions")
        .insert({
          profile_id: pid,
          type: "Descuento" as TransactionType,
          detail: `Sanción en lote (${input.severity})`,
          amount: -amount,
          notes: input.description,
          created_by: staff.id,
        })
        .select("id")
        .single();
      if (txnErr) return { error: txnErr.message };
      transactionId = txn.id;
    }

    const { error: sErr } = await admin.from("sanctions").insert({
      profile_id: pid,
      sanction_type_id: null,
      severity: input.severity,
      description: input.description,
      amount_deducted: amount,
      applied_by: staff.id,
      transaction_id: transactionId,
    });
    if (sErr) return { error: sErr.message };
  }

  await logAudit(
    staff.id,
    "bulk_sanction",
    null,
    `${input.severity} · ${input.description} · ${input.profileIds.length} operadores`
  );

  revalidatePath("/admin/sanciones");
  revalidatePath("/admin/soldados");
  revalidatePath("/dashboard");
  return { success: true, count: input.profileIds.length };
}

/** Otorga una recompensa a múltiples operadores de una vez. */
export async function bulkAwardReward(input: {
  profileIds: string[];
  title: string;
  description: string;
  amount: number | null;
}): Promise<ActionResult & { count?: number }> {
  const staff = await requireCommandStaff();
  if (input.profileIds.length === 0) return { error: "Seleccioná al menos un operador." };
  if (!input.title.trim()) return { error: "El título es obligatorio." };

  const admin = createAdminClient();

  for (const pid of input.profileIds) {
    let transactionId: string | null = null;
    if (input.amount && input.amount > 0) {
      const { data: txn, error: txnErr } = await admin
        .from("transactions")
        .insert({
          profile_id: pid,
          type: "Ajuste Manual" as TransactionType,
          detail: `Recompensa: ${input.title}`,
          amount: input.amount,
          notes: input.description || null,
          created_by: staff.id,
        })
        .select("id")
        .single();
      if (txnErr) return { error: txnErr.message };
      transactionId = txn.id;
    }

    const { error: rErr } = await admin.from("rewards").insert({
      profile_id: pid,
      title: input.title,
      description: input.description || null,
      amount: input.amount,
      awarded_by: staff.id,
      transaction_id: transactionId,
    });
    if (rErr) return { error: rErr.message };
  }

  await logAudit(
    staff.id,
    "bulk_reward",
    null,
    `${input.title} · ${input.profileIds.length} operadores`
  );

  revalidatePath("/admin/recompensas");
  revalidatePath("/dashboard");
  return { success: true, count: input.profileIds.length };
}

// ============================================================
// TIENDA — secciones personalizadas
// ============================================================
export async function createStoreSection(name: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin
    .from("store_sections")
    .insert({ name: name.trim(), sort_order: Date.now() });
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  return { success: true };
}

export async function deleteStoreSection(sectionId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("store_sections").delete().eq("id", sectionId);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  return { success: true };
}

export async function createStoreSectionItem(
  sectionId: string,
  data: { category: string; name: string; price: number; notes?: string | null }
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("store_section_items").insert({
    section_id: sectionId,
    category: data.category,
    name: data.name,
    price: data.price,
    notes: data.notes ?? null,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  return { success: true };
}

export async function updateStoreSectionItem(
  itemId: string,
  patch: Partial<{ category: string; name: string; price: number; stock: number; notes: string | null; min_rank_sort_order: number | null }>
): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("store_section_items").update(patch).eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  return { success: true };
}

export async function deleteStoreSectionItem(itemId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("store_section_items").delete().eq("id", itemId);
  if (error) return { error: error.message };
  revalidatePath("/admin/catalogo");
  return { success: true };
}

// ============================================================
// MERCADO INTERNACIONAL
// ============================================================
export async function buyFromMarket(input: {
  marketItemId: string;
  quantity: number;
  targetTable?: string | null;
  targetItemId?: string | null;
  notes?: string;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (input.quantity < 1) return { error: "La cantidad debe ser al menos 1." };
  const admin = createAdminClient();

  // Fetch market item to get price
  const { data: item, error: itemErr } = await admin
    .from("market_items")
    .select("unit_cost, name, in_stock")
    .eq("id", input.marketItemId)
    .single();
  if (itemErr || !item) return { error: "Ítem no encontrado." };
  if (!item.in_stock) return { error: "Ítem sin stock disponible en el mercado." };

  const totalCost = item.unit_cost * input.quantity;

  // Deduct from treasury
  const { error: txErr } = await admin.from("treasury_transactions").insert({
    type: "armamento" as const,
    amount: -totalCost,
    detail: `Mercado Internacional: ${item.name} x${input.quantity}`,
    created_by: staff.id,
  });
  if (txErr) return { error: txErr.message };

  // Record purchase
  await admin.from("market_purchases").insert({
    market_item_id: input.marketItemId,
    quantity: input.quantity,
    unit_cost: item.unit_cost,
    total_cost: totalCost,
    target_table: input.targetTable ?? null,
    target_item_id: input.targetItemId ?? null,
    purchased_by: staff.id,
    notes: input.notes ?? null,
  });

  // If linked to a store item, increment its stock
  if (input.targetTable && input.targetItemId) {
    const validTables = ["weapons", "equipment", "accessories", "vehicles"] as const;
    type StoreTable = typeof validTables[number];
    if (validTables.includes(input.targetTable as StoreTable)) {
      const { data: storeItem } = await admin
        .from(input.targetTable as StoreTable)
        .select("stock")
        .eq("id", input.targetItemId)
        .single();
      if (storeItem) {
        await admin
          .from(input.targetTable as StoreTable)
          .update({ stock: (storeItem as { stock: number }).stock + input.quantity })
          .eq("id", input.targetItemId);
      }
    }
  }

  revalidatePath("/admin/mercado");
  revalidatePath("/admin/tesoreria");
  revalidatePath("/admin/catalogo");
  return { success: true };
}

export async function createMarketItem(data: {
  category: string;
  name: string;
  description?: string;
  unit_cost: number;
}): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("market_items").insert({
    category: data.category.trim(),
    name: data.name.trim(),
    description: data.description?.trim() || null,
    unit_cost: data.unit_cost,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/mercado");
  return { success: true };
}

// ============================================================
// GASTOS RECURRENTES
// ============================================================
export async function payRecurringExpense(input: {
  expenseId: string;
  amountPaid: number;
  periodLabel: string;
  notes?: string;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  if (input.amountPaid <= 0) return { error: "El monto debe ser mayor a 0." };
  const admin = createAdminClient();

  const { data: expense } = await admin
    .from("recurring_expenses")
    .select("name")
    .eq("id", input.expenseId)
    .single();
  if (!expense) return { error: "Gasto no encontrado." };

  // Deduct from treasury
  const { error: txErr } = await admin.from("treasury_transactions").insert({
    type: "gastos_generales" as const,
    amount: -input.amountPaid,
    detail: `Gasto recurrente: ${expense.name} — ${input.periodLabel}`,
    created_by: staff.id,
  });
  if (txErr) return { error: txErr.message };

  await admin.from("expense_payments").insert({
    expense_id: input.expenseId,
    amount_paid: input.amountPaid,
    period_label: input.periodLabel,
    paid_by: staff.id,
    notes: input.notes ?? null,
  });

  revalidatePath("/admin/gastos");
  revalidatePath("/admin/tesoreria");
  return { success: true };
}

export async function toggleRecurringExpense(expenseId: string, active: boolean): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("recurring_expenses").update({ is_active: active }).eq("id", expenseId);
  if (error) return { error: error.message };
  revalidatePath("/admin/gastos");
  return { success: true };
}

export async function createRecurringExpense(data: {
  name: string;
  description?: string;
  category: string;
  base_amount: number;
  scales_with?: string | null;
  scale_rate?: number;
  frequency: "weekly" | "monthly";
}): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("recurring_expenses").insert({
    name: data.name.trim(),
    description: data.description?.trim() || null,
    category: data.category.trim(),
    base_amount: data.base_amount,
    scales_with: data.scales_with ?? null,
    scale_rate: data.scale_rate ?? 0,
    frequency: data.frequency,
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/gastos");
  return { success: true };
}

// ============================================================
// RENTAS DE ARMAMENTO
// ============================================================
export async function createWeaponRental(input: {
  profileId: string;
  itemName: string;
  itemCategory: string;
  notes?: string;
  expiresAt: string;
  rentalFee?: number;
}): Promise<ActionResult> {
  const staff = await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("weapon_rentals" as never).insert({
    profile_id: input.profileId,
    lent_by_id: staff.id,
    item_name: input.itemName.trim(),
    item_category: input.itemCategory,
    notes: input.notes?.trim() || null,
    expires_at: input.expiresAt,
    rental_fee: input.rentalFee ?? 0,
    status: "active",
  } as never);
  if (error) return { error: (error as { message: string }).message };
  revalidatePath("/admin/armeria");
  return { success: true };
}

export async function returnWeaponRental(rentalId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin
    .from("weapon_rentals" as never)
    .update({ status: "returned", returned_at: new Date().toISOString() } as never)
    .eq("id", rentalId);
  if (error) return { error: (error as { message: string }).message };
  revalidatePath("/admin/armeria");
  return { success: true };
}

export async function listWeaponRentals(): Promise<{ data: unknown[] | null; error: string | null }> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("weapon_rentals" as never)
    .select("*, borrower:profiles!weapon_rentals_profile_id_fkey(callsign), lender:profiles!weapon_rentals_lent_by_id_fkey(callsign)")
    .order("rented_at", { ascending: false });
  if (error) return { data: null, error: (error as { message: string }).message };
  return { data: data ?? [], error: null };
}

// ============================================================
// MERCADO — delete / toggle stock
// ============================================================
export async function deleteMarketItem(itemId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("market_items" as never).delete().eq("id", itemId);
  if (error) return { error: (error as { message: string }).message };
  revalidatePath("/admin/mercado");
  return { success: true };
}

export async function toggleMarketItemStock(itemId: string, inStock: boolean): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("market_items" as never).update({ in_stock: inStock } as never).eq("id", itemId);
  if (error) return { error: (error as { message: string }).message };
  revalidatePath("/admin/mercado");
  return { success: true };
}

// ============================================================
// GASTOS — delete
// ============================================================
export async function deleteRecurringExpense(expenseId: string): Promise<ActionResult> {
  await requireCommandStaff();
  const admin = createAdminClient();
  const { error } = await admin.from("recurring_expenses" as never).delete().eq("id", expenseId);
  if (error) return { error: (error as { message: string }).message };
  revalidatePath("/admin/gastos");
  return { success: true };
}
