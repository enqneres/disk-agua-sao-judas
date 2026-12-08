"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { orderSchema, type OrderInput } from "@/lib/validation";
import type { OrderItem, OrderStatus, PaymentMethod } from "@/lib/types";

export type PlaceOrderResult =
  | { ok: true; code: number; token: string; total: number }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const ERROR_MESSAGES: Record<string, string> = {
  trial_expired: "Esta loja não está recebendo pedidos no momento. Fale direto com a loja pelo WhatsApp.",
  rate_limited: "Muitos pedidos em pouco tempo. Aguarde alguns minutos e tente de novo.",
  product_unavailable: "Algum item não está mais disponível. Atualize a página e refaça a sacola.",
  invalid_change: "O valor do troco precisa ser maior que o total do pedido.",
  store_not_found: "Loja não encontrada.",
};

export async function placeOrder(input: OrderInput): Promise<PlaceOrderResult> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[issue.path.join(".")] ??= issue.message;
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos.", fieldErrors };
  }
  const v = parsed.data;
  if (v.website) return { ok: false, error: "Não foi possível enviar o pedido." }; // honeypot

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_order", {
    p_slug: v.slug,
    p_items: v.items.map((i) => ({
      product_id: i.productId,
      include_vasilhame: i.includeVasilhame,
      quantity: i.quantity,
    })),
    p_customer: v.customer,
    p_payment: v.paymentMethod,
    p_change_for: v.paymentMethod === "dinheiro" ? v.changeFor : null,
    p_notes: v.notes,
    p_scheduled: v.scheduledFor,
  });

  if (error) {
    const key = Object.keys(ERROR_MESSAGES).find((k) => error.message.includes(k));
    return { ok: false, error: key ? ERROR_MESSAGES[key] : "Não foi possível enviar o pedido agora. Tente novamente." };
  }
  const r = data as { code: number; token: string; total: number };
  return { ok: true, code: r.code, token: r.token, total: Number(r.total) };
}

export interface PublicOrder {
  token: string;
  code: number;
  status: OrderStatus;
  total: number;
  items: OrderItem[];
  payment_method: PaymentMethod;
  scheduled_for: string | null;
  created_at: string;
}

export async function getOrderStatuses(tokens: string[]): Promise<PublicOrder[]> {
  const clean = tokens.filter((t) => /^[0-9a-f]{36}$/.test(t)).slice(0, 10);
  if (clean.length === 0) return [];
  const admin = createAdminClient();
  const results = await Promise.all(
    clean.map(async (token) => {
      const { data } = await admin.rpc("get_public_order", { p_token: token });
      return data ? ({ token, ...(data as Omit<PublicOrder, "token">) } as PublicOrder) : null;
    })
  );
  return results.filter((r): r is PublicOrder => r !== null);
}
