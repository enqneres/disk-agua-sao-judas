export type OrderStatus = "novo" | "preparando" | "em_entrega" | "entregue" | "cancelado";
export type PaymentMethod = "pix" | "dinheiro" | "cartao_debito" | "cartao_credito";

export interface Store {
  id: string;
  slug: string;
  name: string;
  business_name: string;
  tagline: string;
  whatsapp: string;
  whatsapp_display: string;
  instagram: string | null;
  pix_key: string;
  pix_recipient: string;
  delivery_fee: number;
  estimated_minutes: string;
  status_mode: "open" | "closed";
  plan: "trial" | "active" | "blocked";
  trial_ends_at: string;
  trial_order_limit: number;
  orders_count: number;
}

export interface Product {
  id: string;
  store_id: string;
  name: string;
  volume: string;
  price: number;
  vasilhame_price: number;
  description: string;
  badge: string | null;
  image_url: string;
  active: boolean;
  sort: number;
}

export interface OrderItem {
  product_id: string;
  name: string;
  unit_price: number;
  vasilhame_price: number;
  include_vasilhame: boolean;
  quantity: number;
  image_url: string;
}

export interface Order {
  id: string;
  store_id: string;
  code: number;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  customer_name: string;
  customer_phone: string;
  street: string;
  number: string;
  neighborhood: string;
  reference: string | null;
  payment_method: PaymentMethod;
  change_for: number | null;
  notes: string | null;
  scheduled_for: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrialState {
  active: boolean;
  blocked: boolean;
  daysLeft: number;
  ordersLeft: number;
  reason: "ok" | "expired_time" | "expired_orders" | "blocked";
}

export function getTrialState(s: Pick<Store, "plan" | "trial_ends_at" | "trial_order_limit" | "orders_count">): TrialState {
  if (s.plan === "active") return { active: false, blocked: false, daysLeft: 0, ordersLeft: 0, reason: "ok" };
  if (s.plan === "blocked") return { active: false, blocked: true, daysLeft: 0, ordersLeft: 0, reason: "blocked" };
  const msLeft = new Date(s.trial_ends_at).getTime() - Date.now();
  const daysLeft = Math.max(0, Math.ceil(msLeft / 86_400_000));
  const ordersLeft = Math.max(0, s.trial_order_limit - s.orders_count);
  if (msLeft <= 0) return { active: true, blocked: true, daysLeft: 0, ordersLeft, reason: "expired_time" };
  if (ordersLeft <= 0) return { active: true, blocked: true, daysLeft, ordersLeft: 0, reason: "expired_orders" };
  return { active: true, blocked: false, daysLeft, ordersLeft, reason: "ok" };
}

export const brl = (v: number) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: "Pix",
  dinheiro: "Dinheiro",
  cartao_debito: "Cartão de Débito (na entrega)",
  cartao_credito: "Cartão de Crédito (na entrega)",
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  novo: "Recebido",
  preparando: "Separando",
  em_entrega: "Saiu para entrega",
  entregue: "Entregue",
  cancelado: "Cancelado",
};
