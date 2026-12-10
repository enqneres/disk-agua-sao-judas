"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import QRCode from "qrcode";
import {
  Bell, Bike, CheckCircle2, ClipboardList, Clock, Copy, Droplets, ExternalLink, Loader2, LogOut,
  MapPin, MessageCircle, Package, Plus, Save, Settings, Share2, ShieldAlert, Tag, Trash2, TrendingUp, XCircle, Download,
} from "lucide-react";
import { logout } from "@/app/auth/actions";
import {
  anonymizeCustomer, deleteProduct, listOrders, saveProduct, saveSettings, setOrderStatus,
} from "@/app/painel/actions";
import { brl, getTrialState, PAYMENT_LABELS, type Order, type OrderStatus, type Product, type Store } from "@/lib/types";

type Tab = "pedidos" | "catalogo" | "loja";

const META: Record<OrderStatus, { label: string; cls: string; next?: OrderStatus; nextLabel?: string }> = {
  novo: { label: "Novo Pedido", cls: "bg-amber-100 text-amber-900 ring-1 ring-amber-300", next: "preparando", nextLabel: "Aceitar e Separar" },
  preparando: { label: "Separando", cls: "bg-indigo-100 text-indigo-900 ring-1 ring-indigo-200", next: "em_entrega", nextLabel: "Despachar Moto" },
  em_entrega: { label: "Em Entrega", cls: "bg-sky-100 text-sky-900 ring-1 ring-sky-300", next: "entregue", nextLabel: "Marcar Entregue" },
  entregue: { label: "Entregue", cls: "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200" },
  cancelado: { label: "Cancelado", cls: "bg-slate-200 text-slate-600" },
};

function chime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [587.33, 880].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.14;
      o.frequency.value = f; g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.38);
    });
  } catch { /* autoplay bloqueado */ }
}

function ago(iso: string) {
  const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "agora mesmo";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return h < 24 ? `há ${h}h` : new Date(iso).toLocaleDateString("pt-BR");
}

export function PanelClient({ initial }: { initial: { store: Store; products: Product[]; orders: Order[]; email: string } }) {
  const [store, setStore] = useState(initial.store);
  const [orders, setOrders] = useState(initial.orders);
  const [products, setProducts] = useState(initial.products);
  const [tab, setTab] = useState<Tab>("pedidos");
  const [filter, setFilter] = useState<"todos" | "ativos" | "novo" | "entregue">("ativos");
  const [toast, setToast] = useState<string | null>(null);
  const knownNew = useRef(new Set(initial.orders.filter((o) => o.status === "novo").map((o) => o.id)));

  const trial = getTrialState(store);
  const link = typeof window !== "undefined" ? `${window.location.origin}/s/${store.slug}` : `/s/${store.slug}`;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const poll = useCallback(async () => {
    const r = await listOrders();
    if (!r) return;
    const fresh = r.orders.filter((o) => o.status === "novo" && !knownNew.current.has(o.id));
    if (fresh.length) {
      fresh.forEach((o) => knownNew.current.add(o.id));
      chime();
      setToast(`Novo pedido ${fresh.map((o) => `#${o.code}`).join(", ")}!`);
    }
    setOrders(r.orders);
    setStore(r.store);
  }, []);

  useEffect(() => {
    const id = setInterval(poll, 6000);
    return () => clearInterval(id);
  }, [poll]);

  const metrics = useMemo(() => {
    const valid = orders.filter((o) => o.status !== "cancelado");
    const today = new Date().toDateString();
    const todays = valid.filter((o) => new Date(o.created_at).toDateString() === today);
    return {
      novos: orders.filter((o) => o.status === "novo").length,
      andamento: orders.filter((o) => o.status === "preparando" || o.status === "em_entrega").length,
      galoes: todays.reduce((s, o) => s + o.items.reduce((a, i) => a + i.quantity, 0), 0),
      receita: todays.reduce((s, o) => s + Number(o.total), 0),
      pedidosHoje: todays.length,
    };
  }, [orders]);

  const filtered = orders.filter((o) =>
    filter === "todos" ? true : filter === "novo" ? o.status === "novo" : filter === "entregue" ? o.status === "entregue"
      : ["novo", "preparando", "em_entrega"].includes(o.status));

  const advance = async (o: Order, status: OrderStatus) => {
    setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
    const r = await setOrderStatus(o.id, status);
    if (!r.ok) { setToast(r.error); poll(); } else setToast(`Pedido #${o.code} → ${META[status].label}`);
  };

  return (
    <div className="min-h-screen bg-[#EEF5FA] pb-16">
      <div className="mx-auto max-w-5xl space-y-5 px-3.5 pt-4 sm:px-6">
        <header className="flex flex-col justify-between gap-4 rounded-3xl bg-[#06266F] p-5 text-white shadow-lg sm:flex-row sm:items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300">Painel da loja</span>
            <h1 className="font-display text-xl font-extrabold">{store.name}</h1>
            <p className="text-xs text-sky-200">{initial.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-2xl bg-white/10 p-1">
              {([["open", "Aberto"], ["closed", "Pausado"]] as const).map(([m, l]) => (
                <button key={m} onClick={async () => {
                  setStore({ ...store, status_mode: m });
                  const r = await saveSettings({ name: store.name, tagline: store.tagline, whatsapp: store.whatsapp, pixKey: store.pix_key, pixRecipient: store.pix_recipient, deliveryFee: Number(store.delivery_fee), estimatedMinutes: store.estimated_minutes, statusMode: m });
                  setToast(r.ok ? `Loja: ${l}` : r.error);
                }} className={`rounded-xl px-3 py-1.5 text-xs font-bold ${store.status_mode === m ? (m === "closed" ? "bg-amber-400 text-slate-950" : "bg-white text-[#06266F]") : "text-sky-100 hover:bg-white/10"}`}>{l}</button>
              ))}
            </div>
            <a href={`/s/${store.slug}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"><ExternalLink className="h-3.5 w-3.5" /> Ver loja</a>
            <form action={logout}><button className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"><LogOut className="h-3.5 w-3.5" /> Sair</button></form>
          </div>
        </header>

        {trial.active && (
          <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 ${trial.blocked ? "border-rose-200 bg-rose-50" : "border-sky-200 bg-white"}`}>
            <div className="flex items-start gap-3">
              {trial.blocked ? <ShieldAlert className="mt-0.5 h-5 w-5 text-rose-600" /> : <Clock className="mt-0.5 h-5 w-5 text-[#0086C9]" />}
              <div>
                <p className={`text-sm font-extrabold ${trial.blocked ? "text-rose-800" : "text-[#06266F]"}`}>
                  {trial.blocked ? "Seu teste grátis terminou — novos pedidos estão pausados" : "Teste grátis em andamento"}
                </p>
                <p className="text-xs text-slate-600">
                  {trial.blocked ? "Seus dados continuam salvos. Ative o plano para voltar a receber pedidos." : `Restam ${trial.daysLeft} dia(s) ou ${trial.ordersLeft} pedido(s) — o que acabar primeiro.`}
                </p>
              </div>
            </div>
            <a href={`https://wa.me/${process.env.NEXT_PUBLIC_SALES_WHATSAPP ?? "5586981654596"}?text=${encodeURIComponent(`Olá! Quero ativar o plano da loja ${store.slug}.`)}`} target="_blank" rel="noreferrer"
              className="rounded-xl bg-[#06266F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0B3C96]">Ativar plano</a>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { l: "Novos na fila", v: metrics.novos, s: metrics.novos ? "Aguardando aceite" : "Tudo em dia", i: Clock },
            { l: "Em andamento", v: metrics.andamento, s: "Separando/entregando", i: Bike },
            { l: "Galões hoje", v: metrics.galoes, s: `em ${metrics.pedidosHoje} pedidos`, i: Droplets },
            { l: "Faturamento hoje", v: brl(metrics.receita), s: "Pedidos não cancelados", i: TrendingUp },
          ].map((k) => (
            <div key={k.l} className="rounded-2xl border border-sky-100 bg-white p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>{k.l}</span><k.i className="h-4 w-4 text-[#0099DB]" /></div>
              <p className="mt-2 font-display text-2xl font-extrabold text-[#06266F]">{k.v}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">{k.s}</p>
            </div>
          ))}
        </section>

        <div className="flex items-center gap-2 overflow-x-auto rounded-2xl border border-sky-100 bg-white p-1.5">
          {([["pedidos", "Pedidos", ClipboardList, metrics.novos], ["catalogo", "Preços & Catálogo", Tag, 0], ["loja", "Loja & Link", Settings, 0]] as const).map(([id, label, Icon, badge]) => (
            <button key={id} onClick={() => setTab(id)} className={`flex min-w-[120px] flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold ${tab === id ? "bg-[#06266F] text-white" : "text-slate-600 hover:bg-sky-50"}`}>
              <Icon className="h-4 w-4" /> {label}
              {badge > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C81E1E] px-1.5 text-[11px] font-extrabold text-white">{badge}</span>}
            </button>
          ))}
        </div>

        {tab === "pedidos" && (
          <section className="animate-fade space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {([["ativos", "Em andamento"], ["novo", `Novos (${metrics.novos})`], ["entregue", "Entregues"], ["todos", `Todos (${orders.length})`]] as const).map(([id, l]) => (
                <button key={id} onClick={() => setFilter(id)} className={`rounded-full px-3 py-1.5 text-xs font-bold ${filter === id ? "bg-[#0086C9] text-white" : "border border-slate-200 bg-white text-slate-600"}`}>{l}</button>
              ))}
              <span className="ml-auto flex items-center gap-1 text-[11px] text-slate-500"><Bell className="h-3 w-3" /> Atualiza sozinho a cada 6s</span>
            </div>
            {filtered.length === 0 ? (
              <div className="rounded-3xl border border-sky-100 bg-white p-10 text-center">
                <Package className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 font-bold text-slate-600">Nenhum pedido aqui ainda.</p>
                <p className="mt-1 text-xs text-slate-500">Divulgue o link da sua loja na aba “Loja & Link”.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filtered.map((o) => {
                  const m = META[o.status];
                  const phone = o.customer_phone.startsWith("55") ? o.customer_phone : `55${o.customer_phone}`;
                  const msg: Record<OrderStatus, string> = {
                    novo: `Olá, ${o.customer_name}! Recebemos seu pedido #${o.code}.`,
                    preparando: `Olá, ${o.customer_name}! Seu pedido #${o.code} está sendo separado.`,
                    em_entrega: `🛵 Olá, ${o.customer_name}! Seu pedido #${o.code} saiu para entrega!`,
                    entregue: `✅ Olá, ${o.customer_name}! Seu pedido #${o.code} foi entregue. Obrigado!`,
                    cancelado: `Olá, ${o.customer_name}. Seu pedido #${o.code} foi cancelado. Qualquer dúvida, estamos por aqui.`,
                  };
                  return (
                    <article key={o.id} className={`flex flex-col justify-between gap-4 rounded-3xl border bg-white p-5 ${o.status === "novo" ? "border-amber-300 ring-2 ring-amber-100" : "border-sky-100"}`}>
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2"><span className="font-display text-lg font-extrabold text-[#06266F]">#{o.code}</span><span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${m.cls}`}>{m.label}</span></div>
                            <p className="mt-0.5 text-xs text-slate-500">{ago(o.created_at)} · <span className="font-semibold text-slate-700">{o.customer_name}</span> · {o.customer_phone}</p>
                          </div>
                          <span className="font-display text-lg font-extrabold text-[#06266F]">{brl(o.total)}</span>
                        </div>
                        <div className="space-y-1.5 rounded-2xl bg-[#F4F9FD] p-3">
                          {o.items.map((it, i) => (
                            <div key={i} className="flex items-center justify-between gap-2 text-xs">
                              <span className="min-w-0 truncate font-bold text-slate-800"><span className="text-[#06266F]">{it.quantity}x</span> {it.name}{" "}
                                <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${it.include_vasilhame ? "bg-amber-200/80 text-amber-950" : "bg-sky-100 text-sky-800"}`}>{it.include_vasilhame ? "C/ Vasilhame" : "Recarga"}</span></span>
                              <span className="shrink-0 font-bold text-slate-700">{brl((it.unit_price + (it.include_vasilhame ? it.vasilhame_price : 0)) * it.quantity)}</span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0099DB]" />
                            <div><p className="font-bold text-slate-800">{o.street}, nº {o.number} — {o.neighborhood}</p>{o.reference && <p className="text-slate-500">Ref.: {o.reference}</p>}</div></div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-800">{PAYMENT_LABELS[o.payment_method]}</span>
                            {o.change_for && <span className="rounded-lg bg-amber-100 px-2.5 py-1 font-extrabold text-amber-900">Troco p/ {brl(o.change_for)} ({brl(o.change_for - o.total)})</span>}
                            {o.scheduled_for && <span className="rounded-lg bg-sky-100 px-2.5 py-1 font-bold text-sky-900">Agendado</span>}
                          </div>
                          {o.notes && <p className="rounded-xl border border-slate-200/70 bg-slate-50 px-3 py-2 italic text-slate-700">“{o.notes}”</p>}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        {m.next && <button onClick={() => advance(o, m.next!)} className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#06266F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0086C9]"><CheckCircle2 className="h-4 w-4" /> {m.nextLabel}</button>}
                        <a href={`https://wa.me/${phone}?text=${encodeURIComponent(msg[o.status])}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"><MessageCircle className="h-4 w-4" /> Zap Cliente</a>
                        {o.status !== "entregue" && o.status !== "cancelado" && (
                          <button onClick={() => advance(o, "cancelado")} title="Cancelar pedido" className="rounded-xl bg-rose-50 p-2.5 text-rose-600 hover:bg-rose-100"><XCircle className="h-4 w-4" /></button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === "catalogo" && <CatalogTab products={products} setProducts={setProducts} onToast={setToast} />}
        {tab === "loja" && <StoreTab store={store} setStore={setStore} link={link} onToast={setToast} />}
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="animate-sheet flex items-center gap-2 rounded-2xl border border-sky-400/30 bg-[#06266F] px-4 py-2.5 text-xs font-bold text-white shadow-xl"><CheckCircle2 className="h-4 w-4 text-emerald-400" /> {toast}</div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#0099DB] focus:outline-none focus:ring-2 focus:ring-sky-100";

const PRODUCT_IMAGES = [
  { label: "Galão Azul", url: "/images/galao-ouro-branco.jpg" },
  { label: "Galão Cristal", url: "/images/galao-dona-mana.jpg" },
  { label: "Bebida / Cerveja", url: "/images/prod-bebida.svg" },
  { label: "Gás P13", url: "/images/prod-gas.svg" },
  { label: "Fardo / Água", url: "/images/prod-fardo.svg" },
];

function CatalogTab({ products, setProducts, onToast }: { products: Product[]; setProducts: (p: Product[]) => void; onToast: (m: string) => void }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    volume: "20 Litros",
    price: "",
    vas: "22",
    hasVasilhame: true,
    imageUrl: "/images/galao-ouro-branco.jpg",
    description: "",
  });
  const [pending, start] = useTransition();

  const reload = async () => {
    const r = await import("@/app/painel/actions").then((m) => m.loadPanel());
    if (r) setProducts(r.products);
  };

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await saveProduct(null, {
        name: draft.name,
        volume: draft.volume,
        price: parseFloat(draft.price.replace(",", ".")),
        vasilhamePrice: draft.hasVasilhame ? parseFloat(draft.vas.replace(",", ".")) || 0 : 0,
        description: draft.description,
        imageUrl: draft.imageUrl,
        active: true,
      });
      if (!r.ok) return onToast(r.error);
      onToast("Produto adicionado!");
      setAdding(false);
      setDraft({
        name: "",
        volume: "20 Litros",
        price: "",
        vas: "22",
        hasVasilhame: true,
        imageUrl: "/images/galao-ouro-branco.jpg",
        description: "",
      });
      reload();
    });
  };

  return (
    <section className="animate-fade space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-display text-lg font-extrabold text-[#06266F]">Produtos & Tabela de Preços</h2><p className="text-xs text-slate-500">Cadastre águas, gás, bebidas, gelo ou qualquer mercadoria. Aparece na hora na loja.</p></div>
        <button onClick={() => setAdding((v) => !v)} className="flex items-center gap-1.5 rounded-xl bg-[#06266F] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#0086C9]"><Plus className="h-4 w-4" /> Novo produto</button>
      </div>
      {adding && (
        <form onSubmit={create} className="space-y-4 rounded-3xl border-2 border-sky-200 bg-white p-5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, hasVasilhame: true, volume: "20 Litros", imageUrl: "/images/galao-ouro-branco.jpg" })}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${draft.hasVasilhame ? "bg-[#06266F] text-white" : "bg-slate-100 text-slate-600"}`}
            >
              Com vasilhame retornável (Água / Gás)
            </button>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, hasVasilhame: false, volume: "Unidade", vas: "0", imageUrl: "/images/prod-bebida.svg" })}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${!draft.hasVasilhame ? "bg-[#06266F] text-white" : "bg-slate-100 text-slate-600"}`}
            >
              Sem vasilhame (Bebida / Fardo / Gelo)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input className={`${inputCls} sm:col-span-2`} required placeholder={draft.hasVasilhame ? "Nome (ex.: Indaiá, Gás P13)" : "Nome (ex.: Heineken 600ml, Fardo Água)"} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <input className={inputCls} placeholder={draft.hasVasilhame ? "Tamanho (ex.: 20 Litros)" : "Unidade (ex.: Caixa 12x, 350ml)"} value={draft.volume} onChange={(e) => setDraft({ ...draft, volume: e.target.value })} />
            <input className={inputCls} required type="number" step="0.5" min="0" placeholder="Preço R$" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            {draft.hasVasilhame && (
              <input className={inputCls} type="number" step="1" min="0" placeholder="Valor do vasilhame R$" value={draft.vas} onChange={(e) => setDraft({ ...draft, vas: e.target.value })} />
            )}
            <input className={`${inputCls} ${draft.hasVasilhame ? "sm:col-span-3" : "sm:col-span-4"}`} placeholder="Descrição curta (opcional, ex.: Gelada, pronta para entrega)" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} maxLength={200} />
          </div>

          <div>
            <p className="mb-2 text-xs font-bold text-slate-600">Imagem do card</p>
            <div className="flex flex-wrap gap-2">
              {PRODUCT_IMAGES.map((img) => (
                <button
                  key={img.url}
                  type="button"
                  onClick={() => setDraft({ ...draft, imageUrl: img.url })}
                  className={`flex items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-xs font-bold transition ${
                    draft.imageUrl === img.url ? "border-[#0099DB] bg-sky-50 text-[#06266F]" : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt={img.label} className="h-7 w-7 rounded-lg bg-[#F4F9FD] object-contain" />
                  <span>{img.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAdding(false)} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100">Cancelar</button>
            <button disabled={pending} className="flex items-center gap-1.5 rounded-xl bg-[#0086C9] px-4 py-2 text-xs font-bold text-white">{pending && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Salvar</button>
          </div>
        </form>
      )}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {products.map((p) => <ProductCard key={p.id} p={p} onToast={onToast} onChanged={reload} />)}
      </div>
    </section>
  );
}

function ProductCard({ p, onToast, onChanged }: { p: Product; onToast: (m: string) => void; onChanged: () => void }) {
  const [price, setPrice] = useState(String(p.price));
  const [vas, setVas] = useState(String(p.vasilhame_price));
  const [pending, start] = useTransition();
  const dirty = parseFloat(price) !== Number(p.price) || parseFloat(vas) !== Number(p.vasilhame_price);
  const hasVasilhame = Number(p.vasilhame_price) > 0;

  const save = (patch: Partial<{ active: boolean }> = {}) =>
    start(async () => {
      const r = await saveProduct(p.id, {
        name: p.name, volume: p.volume, price: parseFloat(price.replace(",", ".")), vasilhamePrice: parseFloat(vas.replace(",", ".")) || 0,
        description: p.description, badge: p.badge, active: patch.active ?? p.active,
      });
      onToast(r.ok ? `${p.name} atualizado!` : r.error);
      if (r.ok) onChanged();
    });

  return (
    <div className={`flex gap-3.5 rounded-3xl border bg-white p-4 ${p.active ? "border-sky-100" : "border-slate-200 opacity-75"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image_url} alt={p.name} className="h-20 w-20 shrink-0 rounded-2xl bg-[#F4F9FD] object-contain p-1.5" />
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div><h3 className="font-display text-base font-extrabold leading-tight text-[#06266F]">{p.name}</h3><p className="text-[11px] text-slate-500">{p.volume}</p></div>
          <button disabled={pending} onClick={() => save({ active: !p.active })} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${p.active ? "bg-emerald-100 text-emerald-800" : "bg-slate-200 text-slate-600"}`}>{p.active ? "Ativo" : "Pausado"}</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[10px] font-bold uppercase text-slate-500">{hasVasilhame ? "Recarga (R$)" : "Preço (R$)"}<input type="number" step="0.5" min="0" value={price} onChange={(e) => setPrice(e.target.value)} className={`${inputCls} mt-0.5 font-bold text-[#06266F]`} /></label>
          <label className="text-[10px] font-bold uppercase text-slate-500">+ Vasilhame (0 = não usa)<input type="number" step="1" min="0" value={vas} onChange={(e) => setVas(e.target.value)} className={`${inputCls} mt-0.5 font-bold`} /></label>
        </div>
        <div className="flex items-center justify-between">
          <button onClick={async () => { if (confirm(`Excluir ${p.name}?`)) { const r = await deleteProduct(p.id); onToast(r.ok ? "Produto excluído." : r.error); if (r.ok) onChanged(); } }} className="flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline"><Trash2 className="h-3.5 w-3.5" /> Excluir</button>
          {dirty && <button disabled={pending} onClick={() => save()} className="flex items-center gap-1 rounded-lg bg-[#06266F] px-3 py-1.5 text-xs font-bold text-white">{pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Salvar</button>}
        </div>
      </div>
    </div>
  );
}

function StoreTab({ store, setStore, link, onToast }: { store: Store; setStore: (s: Store) => void; link: string; onToast: (m: string) => void }) {
  const [f, setF] = useState({
    name: store.name, tagline: store.tagline, whatsapp: store.whatsapp, pixKey: store.pix_key, pixRecipient: store.pix_recipient,
    deliveryFee: String(store.delivery_fee), estimatedMinutes: store.estimated_minutes,
  });
  const [pending, start] = useTransition();
  const [qr, setQr] = useState("");
  const [lgpdPhone, setLgpdPhone] = useState("");

  useEffect(() => { QRCode.toDataURL(link, { width: 320, margin: 1, color: { dark: "#06266F" } }).then(setQr).catch(() => {}); }, [link]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await saveSettings({ ...f, deliveryFee: parseFloat(f.deliveryFee.replace(",", ".")) || 0, statusMode: store.status_mode });
      if (r.ok) { setStore({ ...store, name: f.name, tagline: f.tagline, pix_key: f.pixKey, pix_recipient: f.pixRecipient, delivery_fee: parseFloat(f.deliveryFee) || 0, estimated_minutes: f.estimatedMinutes }); }
      onToast(r.ok ? "Configurações salvas!" : r.error);
    });
  };

  return (
    <section className="animate-fade grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="rounded-3xl border border-sky-100 bg-white p-5">
          <h2 className="font-display text-base font-extrabold text-[#06266F]">Link da sua loja</h2>
          <p className="mt-2 break-all rounded-xl bg-sky-50 px-3 py-2.5 font-mono text-xs font-bold text-[#06266F]">{link}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={async () => { await navigator.clipboard.writeText(link); onToast("Link copiado!"); }} className="flex items-center gap-1.5 rounded-xl bg-[#06266F] px-3.5 py-2 text-xs font-bold text-white"><Copy className="h-3.5 w-3.5" /> Copiar</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`Peça sua água pelo nosso app: ${link}`)}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800"><Share2 className="h-3.5 w-3.5" /> Compartilhar no WhatsApp</a>
          </div>
          {qr && (
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-dashed border-sky-300 bg-[#F2F8FC] p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt="QR Code da loja" className="h-28 w-28 rounded-lg bg-white p-1" />
              <div>
                <p className="text-xs font-bold text-[#06266F]">QR Code para rótulo, ímã e balcão</p>
                <a href={qr} download={`qrcode-${store.slug}.png`} className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-[#06266F] shadow-xs"><Download className="h-3.5 w-3.5" /> Baixar PNG</a>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-sky-100 bg-white p-5">
          <h2 className="font-display text-base font-extrabold text-[#06266F]">Privacidade dos clientes (LGPD)</h2>
          <p className="mt-1 text-xs text-slate-500">Se um cliente pedir a exclusão dos dados, informe o telefone dele para anonimizar todos os pedidos dele nesta loja.</p>
          <div className="mt-3 flex gap-2">
            <input className={inputCls} placeholder="Telefone do cliente" value={lgpdPhone} onChange={(e) => setLgpdPhone(e.target.value)} />
            <button onClick={async () => {
              if (!confirm("Anonimizar os dados deste cliente? Esta ação não pode ser desfeita.")) return;
              const r = await anonymizeCustomer(lgpdPhone);
              onToast(r.ok ? `${r.count} pedido(s) anonimizado(s).` : r.error);
            }} className="shrink-0 rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100">Anonimizar</button>
          </div>
        </div>
      </div>

      <form onSubmit={save} className="space-y-3 rounded-3xl border border-sky-100 bg-white p-5">
        <h2 className="font-display text-base font-extrabold text-[#06266F]">Dados da loja</h2>
        <label className="block text-xs font-bold text-slate-600">Nome da loja<input className={`${inputCls} mt-1`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
        <label className="block text-xs font-bold text-slate-600">Frase de destaque<input className={`${inputCls} mt-1`} value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></label>
        <label className="block text-xs font-bold text-slate-600">WhatsApp (com DDD)<input className={`${inputCls} mt-1 font-mono`} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} required /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs font-bold text-slate-600">Taxa de entrega (R$)<input type="number" step="0.5" min="0" className={`${inputCls} mt-1`} value={f.deliveryFee} onChange={(e) => setF({ ...f, deliveryFee: e.target.value })} /></label>
          <label className="block text-xs font-bold text-slate-600">Tempo estimado<input className={`${inputCls} mt-1`} value={f.estimatedMinutes} onChange={(e) => setF({ ...f, estimatedMinutes: e.target.value })} /></label>
        </div>
        <label className="block text-xs font-bold text-slate-600">Chave Pix<input className={`${inputCls} mt-1 font-mono`} value={f.pixKey} onChange={(e) => setF({ ...f, pixKey: e.target.value })} /></label>
        <label className="block text-xs font-bold text-slate-600">Nome do recebedor do Pix<input className={`${inputCls} mt-1`} value={f.pixRecipient} onChange={(e) => setF({ ...f, pixRecipient: e.target.value })} /></label>
        <button disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#06266F] py-3 text-sm font-bold text-white hover:bg-[#0086C9] disabled:opacity-60">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Salvar configurações</button>
      </form>
    </section>
  );
}
