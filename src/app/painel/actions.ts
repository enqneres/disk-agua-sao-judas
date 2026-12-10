"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { productSchema, storeSettingsSchema } from "@/lib/validation";
import type { Order, OrderStatus, Product, Store } from "@/lib/types";

type Result = { ok: true } | { ok: false; error: string };

/** Resolve o usuário e a loja dele. Toda consulta abaixo roda COM a RLS (cliente do usuário). */
async function context() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: member } = await supabase
    .from("store_members")
    .select("store_id")
    .eq("user_id", auth.user.id)
    .limit(1)
    .maybeSingle();
  if (!member) return null;
  return { supabase, storeId: member.store_id as string, userId: auth.user.id };
}

export async function loadPanel(): Promise<{ store: Store; products: Product[]; orders: Order[]; email: string } | null> {
  const ctx = await context();
  if (!ctx) return null;
  const { supabase, storeId } = ctx;
  const { data: auth } = await supabase.auth.getUser();
  const [{ data: store }, { data: products }, { data: orders }] = await Promise.all([
    supabase.from("stores").select("*").eq("id", storeId).single(),
    supabase.from("products").select("*").eq("store_id", storeId).order("sort").order("created_at"),
    supabase.from("orders").select("*").eq("store_id", storeId).order("created_at", { ascending: false }).limit(100),
  ]);
  if (!store) return null;
  return { store: store as Store, products: (products ?? []) as Product[], orders: (orders ?? []) as Order[], email: auth.user?.email ?? "" };
}

export async function listOrders(): Promise<{ orders: Order[]; store: Store } | null> {
  const ctx = await context();
  if (!ctx) return null;
  const [{ data: orders }, { data: store }] = await Promise.all([
    ctx.supabase.from("orders").select("*").eq("store_id", ctx.storeId).order("created_at", { ascending: false }).limit(100),
    ctx.supabase.from("stores").select("*").eq("id", ctx.storeId).single(),
  ]);
  if (!store) return null;
  return { orders: (orders ?? []) as Order[], store: store as Store };
}

const STATUSES: OrderStatus[] = ["novo", "preparando", "em_entrega", "entregue", "cancelado"];

export async function setOrderStatus(orderId: string, status: OrderStatus): Promise<Result> {
  if (!STATUSES.includes(status) || !/^[0-9a-f-]{36}$/.test(orderId)) return { ok: false, error: "Dados inválidos." };
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Sessão expirada. Entre novamente." };
  const { error } = await ctx.supabase.from("orders").update({ status }).eq("id", orderId).eq("store_id", ctx.storeId);
  return error ? { ok: false, error: "Não foi possível atualizar o pedido." } : { ok: true };
}

export async function saveProduct(
  id: string | null,
  input: { name: string; volume: string; price: number; vasilhamePrice: number; description?: string; badge?: string | null; imageUrl?: string; active: boolean }
): Promise<Result> {
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os campos do produto." };
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Sessão expirada. Entre novamente." };
  const v = parsed.data;
  const row = {
    name: v.name, volume: v.volume, price: v.price, vasilhame_price: v.vasilhamePrice,
    description: v.description, badge: v.badge || null, active: v.active,
    ...(v.imageUrl ? { image_url: v.imageUrl } : {}),
  };
  const q = id
    ? ctx.supabase.from("products").update(row).eq("id", id).eq("store_id", ctx.storeId)
    : ctx.supabase.from("products").insert({ ...row, store_id: ctx.storeId });
  const { error } = await q;
  if (error) return { ok: false, error: "Não foi possível salvar o produto." };
  revalidatePath("/s/[slug]", "page");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<Result> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Sessão expirada. Entre novamente." };
  const { error } = await ctx.supabase.from("products").delete().eq("id", id).eq("store_id", ctx.storeId);
  if (error) return { ok: false, error: "Não foi possível excluir." };
  revalidatePath("/s/[slug]", "page");
  return { ok: true };
}

export async function saveSettings(input: {
  name: string; tagline: string; whatsapp: string; pixKey: string; pixRecipient: string;
  deliveryFee: number; estimatedMinutes: string; statusMode: "open" | "closed";
}): Promise<Result> {
  const parsed = storeSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Confira os campos da loja (WhatsApp com DDD, valores válidos)." };
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Sessão expirada. Entre novamente." };
  const v = parsed.data;
  const wa = v.whatsapp.startsWith("55") && v.whatsapp.length > 11 ? v.whatsapp : `55${v.whatsapp}`;
  const d = wa.slice(2);
  const display = d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  const { error } = await ctx.supabase.from("stores").update({
    name: v.name, business_name: v.name, tagline: v.tagline, whatsapp: wa, whatsapp_display: display,
    pix_key: v.pixKey, pix_recipient: v.pixRecipient, delivery_fee: v.deliveryFee,
    estimated_minutes: v.estimatedMinutes, status_mode: v.statusMode,
  }).eq("id", ctx.storeId);
  if (error) return { ok: false, error: "Não foi possível salvar as configurações." };
  revalidatePath("/s/[slug]", "page");
  return { ok: true };
}

export async function anonymizeCustomer(phone: string): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 13) return { ok: false, error: "Telefone inválido." };
  const ctx = await context();
  if (!ctx) return { ok: false, error: "Sessão expirada. Entre novamente." };
  const { data, error } = await ctx.supabase.rpc("anonymize_customer", { p_store: ctx.storeId, p_phone: digits });
  if (error) return { ok: false, error: "Não foi possível anonimizar." };
  return { ok: true, count: Number(data) };
}
