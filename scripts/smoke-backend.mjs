// Smoke test do backend: lê .env.local, NUNCA imprime chaves.
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()])
);
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const admin = createClient(url, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const anon = createClient(url, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });

const ok = (name, cond, extra = "") => console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
const slug = `teste-${Date.now().toString(36)}`;
let storeId;

try {
  // 1. Tabelas existem
  for (const t of ["stores", "store_members", "products", "orders"]) {
    const { error } = await admin.from(t).select("*", { head: true, count: "exact" }).limit(1);
    ok(`tabela ${t} existe (service_role)`, !error, error?.message);
  }

  // 2. RLS: anon não lê nada
  for (const t of ["stores", "products", "orders", "store_members"]) {
    const { data, error } = await anon.from(t).select("*").limit(1);
    ok(`RLS bloqueia anon em ${t}`, !!error || (data ?? []).length === 0, error ? `erro: ${error.code}` : "0 linhas");
  }
  const insAnon = await anon.from("stores").insert({ slug: "x-hack", name: "x", business_name: "x", whatsapp: "5586999999999", whatsapp_display: "x" });
  ok("anon NÃO consegue criar loja", !!insAnon.error, insAnon.error?.code);

  // 3. Funções só para service_role
  const rpcAnon = await anon.rpc("create_order", { p_slug: "x", p_items: [], p_customer: {}, p_payment: "pix", p_change_for: null, p_notes: "", p_scheduled: "" });
  ok("anon NÃO executa create_order", !!rpcAnon.error, rpcAnon.error?.code);

  // 4. Fluxo completo com loja temporária
  const { data: store, error: se } = await admin.from("stores").insert({
    slug, name: "Loja Teste", business_name: "Loja Teste", whatsapp: "5586999990000", whatsapp_display: "(86) 99999-0000", delivery_fee: 2,
  }).select("*").single();
  ok("cria loja (trial padrão 7d/100)", !se && store.plan === "trial" && store.trial_order_limit === 100, se?.message);
  storeId = store?.id;

  const { data: prod } = await admin.from("products").insert({ store_id: storeId, name: "Agua Teste", price: 8, vasilhame_price: 22 }).select("id").single();
  const customer = { name: "Cliente Teste", phone: "(86) 99999-1111", street: "Rua A", number: "10", neighborhood: "Centro", reference: "" };

  const o1 = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: true, quantity: 2 }],
    p_customer: customer, p_payment: "dinheiro", p_change_for: 100, p_notes: "teste", p_scheduled: "",
  });
  // (8+22)*2 + 2 frete = 62
  ok("create_order recalcula total no servidor (62.00)", !o1.error && Number(o1.data.total) === 62, o1.error?.message);

  const pub = await admin.rpc("get_public_order", { p_token: o1.data?.token });
  ok("get_public_order por token", pub.data?.code === 1 && !("customer_phone" in (pub.data ?? {})), "sem dados pessoais");

  const bad = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: false, quantity: 999 }],
    p_customer: customer, p_payment: "pix", p_change_for: null, p_notes: "", p_scheduled: "",
  });
  ok("rejeita quantidade absurda", !!bad.error, bad.error?.message);

  const trick = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: false, quantity: 1 }],
    p_customer: customer, p_payment: "dinheiro", p_change_for: 5, p_notes: "", p_scheduled: "",
  });
  ok("rejeita troco menor que o total", !!trick.error, trick.error?.message);

  // 5. Trial por limite de pedidos
  await admin.from("stores").update({ trial_order_limit: 1 }).eq("id", storeId);
  const lim = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: false, quantity: 1 }],
    p_customer: { ...customer, phone: "(86) 98888-2222" }, p_payment: "pix", p_change_for: null, p_notes: "", p_scheduled: "",
  });
  ok("trial bloqueia ao atingir limite de pedidos", lim.error?.message?.includes("trial_expired"), lim.error?.message);

  // 6. Trial por tempo
  await admin.from("stores").update({ trial_order_limit: 100, trial_ends_at: new Date(Date.now() - 1000).toISOString() }).eq("id", storeId);
  const exp = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: false, quantity: 1 }],
    p_customer: { ...customer, phone: "(86) 98888-2222" }, p_payment: "pix", p_change_for: null, p_notes: "", p_scheduled: "",
  });
  ok("trial bloqueia ao passar de 7 dias", exp.error?.message?.includes("trial_expired"), exp.error?.message);

  // 7. Plano ativo libera
  await admin.from("stores").update({ plan: "active" }).eq("id", storeId);
  const act = await admin.rpc("create_order", {
    p_slug: slug, p_items: [{ product_id: prod.id, include_vasilhame: false, quantity: 1 }],
    p_customer: { ...customer, phone: "(86) 98888-2222" }, p_payment: "pix", p_change_for: null, p_notes: "", p_scheduled: "",
  });
  ok("plano ativo volta a aceitar pedidos", !act.error && act.data.code === 2, act.error?.message);
} catch (e) {
  console.log("ERRO inesperado:", e.message);
} finally {
  if (storeId) {
    await admin.from("stores").delete().eq("id", storeId);
    console.log("limpeza: loja de teste removida");
  }
}
