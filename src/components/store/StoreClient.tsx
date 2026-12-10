"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  Bike, Check, ChevronRight, ClipboardList, Clock, Copy, Droplets, Loader2, MapPin,
  Minus, PackagePlus, Plus, RefreshCw, RotateCcw, ShoppingBag, X, MessageCircle, Package, CheckCircle2, XCircle,
} from "lucide-react";
import { brl, PAYMENT_LABELS, STATUS_LABELS, type OrderItem, type OrderStatus, type PaymentMethod, type Product } from "@/lib/types";
import { getOrderStatuses, placeOrder, type PublicOrder } from "@/app/s/[slug]/actions";

export interface PublicStore {
  slug: string;
  name: string;
  businessName: string;
  tagline: string;
  whatsapp: string;
  whatsappDisplay: string;
  instagram: string | null;
  pixKey: string;
  pixRecipient: string;
  deliveryFee: number;
  estimatedMinutes: string;
  open: boolean;
  acceptingOrders: boolean;
}

interface CartLine {
  productId: string;
  name: string;
  price: number;
  vasilhame: number;
  includeVasilhame: boolean;
  quantity: number;
  image: string;
}

interface Profile {
  name: string; phone: string; street: string; number: string; neighborhood: string; reference: string;
}
interface ConfirmedOrderSummary {
  code: number;
  token: string;
  total: number;
  items: CartLine[];
  customer: Profile;
  paymentMethod: PaymentMethod;
  changeFor: number | null;
  notes: string;
  scheduledFor: string;
}

const EMPTY_PROFILE: Profile = { name: "", phone: "", street: "", number: "", neighborhood: "", reference: "" };

const lineUnit = (l: CartLine) => l.price + (l.includeVasilhame ? l.vasilhame : 0);
const STEPS: OrderStatus[] = ["novo", "preparando", "em_entrega", "entregue"];

function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const loaded = useRef(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw));
    } catch { /* ignore */ }
    loaded.current = true;
  }, [key]);
  useEffect(() => {
    if (loaded.current) localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue] as const;
}

export function StoreClient({ store, products }: { store: PublicStore; products: Product[] }) {
  const k = (s: string) => `da:${store.slug}:${s}`;
  const [cart, setCart] = useState<CartLine[]>([]);
  const [profile, setProfile] = useLocal<Profile>(k("profile"), EMPTY_PROFILE);
  const [tokens, setTokens] = useLocal<string[]>(k("orders"), []);
  const [tab, setTab] = useState<"catalogo" | "pedidos">("catalogo");
  const [selected, setSelected] = useState<Product | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrderSummary | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [orders, setOrders] = useState<PublicOrder[]>([]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // Acompanhamento em tempo real por polling (somente via servidor)
  const refresh = useCallback(async () => {
    if (tokens.length === 0) return setOrders([]);
    setOrders(await getOrderStatuses(tokens));
  }, [tokens]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 6000);
    return () => clearInterval(id);
  }, [refresh]);

  const activeCount = orders.filter((o) => o.status !== "entregue" && o.status !== "cancelado").length;
  const count = cart.reduce((s, l) => s + l.quantity, 0);
  const subtotal = cart.reduce((s, l) => s + lineUnit(l) * l.quantity, 0);

  const add = (p: Product, vas: boolean, qty: number) =>
    setCart((prev) => {
      const i = prev.findIndex((l) => l.productId === p.id && l.includeVasilhame === vas);
      if (i >= 0) {
        const copy = [...prev];
        copy[i] = { ...copy[i], quantity: copy[i].quantity + qty };
        return copy;
      }
      return [...prev, {
        productId: p.id, name: `${p.name} ${p.volume}`, price: p.price, vasilhame: p.vasilhame_price,
        includeVasilhame: vas, quantity: qty, image: p.image_url,
      }];
    });

  const change = (id: string, vas: boolean, d: number) =>
    setCart((prev) =>
      prev.map((l) => (l.productId === id && l.includeVasilhame === vas ? { ...l, quantity: l.quantity + d } : l))
        .filter((l) => l.quantity > 0)
    );

  const refillQty = (id: string) => cart.find((l) => l.productId === id && !l.includeVasilhame)?.quantity ?? 0;

  const repeat = (o: PublicOrder) => {
    const lines: CartLine[] = [];
    for (const it of o.items) {
      const p = products.find((x) => x.id === it.product_id);
      if (!p) continue;
      lines.push({
        productId: p.id, name: `${p.name} ${p.volume}`, price: p.price, vasilhame: p.vasilhame_price,
        includeVasilhame: it.include_vasilhame, quantity: it.quantity, image: p.image_url,
      });
    }
    if (lines.length === 0) return setToast("Esses itens não estão mais disponíveis.");
    setCart(lines);
    setCheckout(true);
  };

  const last = orders[0];

  return (
    <div className="min-h-screen pb-28">
      <div className="mx-auto max-w-3xl space-y-5 px-3.5 pt-3 sm:px-6 sm:pt-5">
        {/* Header */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06266F] via-[#0B3C96] to-[#0099DB] p-5 text-white shadow-xl shadow-sky-900/20">
          <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-sky-200">{store.businessName}</p>
              <h1 className="font-display text-2xl font-extrabold leading-tight">{store.name}</h1>
              <p className="mt-1 text-sm text-sky-100">{store.tagline}</p>
            </div>
            <a
              href={`https://wa.me/${store.whatsapp}`}
              target="_blank" rel="noreferrer" aria-label="Falar no WhatsApp"
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-white shadow-md hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4" /> <span className="hidden sm:inline">Zap</span>
            </a>
          </div>
          <div className="relative mt-4 flex flex-wrap gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ${
              store.open ? "bg-emerald-400/20 text-emerald-100 ring-emerald-300/40" : "bg-amber-400/20 text-amber-100 ring-amber-300/40"}`}>
              <span className={`h-2 w-2 rounded-full ${store.open ? "animate-pulse bg-emerald-300" : "bg-amber-300"}`} />
              {store.open ? "Aberto para entregas" : "Entregas pausadas"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <Bike className="h-3.5 w-3.5 text-sky-200" />
              {store.deliveryFee === 0 ? "Entrega grátis" : `Entrega ${brl(store.deliveryFee)}`} · {store.estimatedMinutes}
            </span>
          </div>
        </header>

        {!store.acceptingOrders && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
            Esta loja não está recebendo pedidos pelo app no momento. Fale direto no WhatsApp {store.whatsappDisplay}.
          </div>
        )}

        {tab === "catalogo" && (
          <div className="animate-fade space-y-5">
            {last && (
              <section className="flex items-center justify-between gap-3 rounded-2xl border border-sky-100 bg-white p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[#0099DB]"><RotateCcw className="h-5 w-5" /></div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Pedir novamente em 1 toque</p>
                    <p className="truncate text-sm font-bold text-[#06266F]">{last.items.map((i) => `${i.quantity}x ${i.name}`).join(" + ")}</p>
                  </div>
                </div>
                <button onClick={() => repeat(last)} className="flex shrink-0 items-center gap-1 rounded-xl bg-[#06266F] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[#09328E]">
                  Repetir <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </section>
            )}

            <section className="space-y-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0086C9]"><Droplets className="h-3.5 w-3.5" /> Cardápio</span>
                <h2 className="font-display text-xl font-extrabold text-[#06266F]">
                  {products.some((p) => Number(p.vasilhame_price) === 0) ? "Nossos produtos" : "Escolha sua água"}
                </h2>
              </div>
              {products.length === 0 ? (
                <p className="rounded-2xl bg-white p-6 text-center text-sm text-slate-500">Nenhum produto disponível no momento.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
                  {products.map((p) => {
                    const q = refillQty(p.id);
                    const hasVasilhame = Number(p.vasilhame_price) > 0;
                    return (
                      <div key={p.id} className="flex flex-col overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-xs transition hover:shadow-md">
                        <button onClick={() => setSelected(p)} className="relative flex aspect-square items-center justify-center bg-[#F4F9FD] p-3">
                          {p.badge && <span className="absolute left-2.5 top-2.5 z-10 rounded-full border border-sky-100 bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#06266F]">{p.badge}</span>}
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.image_url} alt={p.name} className="h-full w-full object-contain" />
                        </button>
                        <div className="flex flex-1 flex-col justify-between p-3.5">
                          <div onClick={() => setSelected(p)} className="cursor-pointer">
                            <h3 className="font-display text-base font-extrabold leading-tight text-[#06266F]">{p.name}</h3>
                            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                              {p.volume}{hasVasilhame ? " · Recarga" : ""}
                            </p>
                          </div>
                          <div className="mt-3 space-y-2">
                            <span className="font-display text-xl font-extrabold text-[#06266F]">{brl(p.price)}</span>
                            {q === 0 ? (
                              <button
                                disabled={!store.acceptingOrders}
                                onClick={() => { add(p, false, 1); setToast(`${p.name} adicionado!`); }}
                                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#06266F] py-2.5 text-xs font-bold text-white hover:bg-[#0086C9] disabled:opacity-50"
                              ><Plus className="h-3.5 w-3.5" /> Adicionar</button>
                            ) : (
                              <div className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50 p-1">
                                <button onClick={() => change(p.id, false, -1)} className="flex h-7 w-8 items-center justify-center rounded-lg bg-white text-[#06266F]"><Minus className="h-3.5 w-3.5" /></button>
                                <span className="font-display text-sm font-extrabold text-[#06266F]">{q}</span>
                                <button onClick={() => change(p.id, false, 1)} className="flex h-7 w-8 items-center justify-center rounded-lg bg-[#06266F] text-white"><Plus className="h-3.5 w-3.5" /></button>
                              </div>
                            )}
                            {hasVasilhame && (
                              <button onClick={() => setSelected(p)} className="w-full py-0.5 text-center text-[11px] font-semibold text-sky-700 hover:text-[#06266F]">Precisa do vasilhame?</button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === "pedidos" && (
          <Tracker orders={orders} store={store} onRepeat={repeat} onToast={setToast} onStart={() => setTab("catalogo")} />
        )}

        <footer className="pb-4 pt-2 text-center text-[11px] text-slate-400">
          <Link href="/privacidade" className="hover:underline">Privacidade</Link> · Feito com Disk Água
        </footer>
      </div>

      {count > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[72px] z-30 px-3.5 sm:px-6">
          <div className="pointer-events-auto mx-auto max-w-3xl">
            <button onClick={() => setCheckout(true)} className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#06266F] to-[#0086C9] px-4 py-3.5 text-white shadow-xl shadow-sky-900/30">
              <span className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/20 font-display text-sm font-extrabold">{count}</span>
                <span className="text-sm font-bold">Ver sacola e finalizar</span>
              </span>
              <span className="flex items-center gap-1 font-display text-base font-extrabold">{brl(subtotal)} <ChevronRight className="h-4 w-4" /></span>
            </button>
          </div>
        </div>
      )}

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-sky-100 bg-white/95 px-4 py-2 backdrop-blur-md">
        <div className="mx-auto grid max-w-3xl grid-cols-2 gap-2">
          {([
            { id: "catalogo", label: "Pedir Água", icon: Droplets, badge: 0 },
            { id: "pedidos", label: "Meus Pedidos", icon: ClipboardList, badge: activeCount },
          ] as const).map((it) => (
            <button key={it.id} onClick={() => setTab(it.id)}
              className={`relative flex flex-col items-center rounded-xl py-1.5 transition ${tab === it.id ? "bg-sky-50 font-extrabold text-[#06266F]" : "font-semibold text-slate-500"}`}>
              <div className="relative">
                <it.icon className={`h-5 w-5 ${tab === it.id ? "text-[#0086C9]" : ""}`} />
                {it.badge > 0 && <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C81E1E] px-1 text-[10px] font-extrabold text-white">{it.badge}</span>}
              </div>
              <span className="mt-0.5 text-[11px]">{it.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
          <div className="animate-sheet flex items-center gap-2 rounded-2xl border border-sky-400/30 bg-[#06266F] px-4 py-2.5 text-xs font-bold text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> {toast}
          </div>
        </div>
      )}

      {selected && (
        <ProductSheet
          product={selected}
          disabled={!store.acceptingOrders}
          onClose={() => setSelected(null)}
          onConfirm={(vas, qty) => { add(selected, vas, qty); setToast(`${qty}x ${selected.name} adicionado!`); setSelected(null); }}
        />
      )}

      {checkout && (
        <Checkout
          store={store}
          cart={cart}
          profile={profile}
          onChangeQty={change}
          onClose={() => setCheckout(false)}
          onDone={(summary, p) => {
            setTokens((prev) => [summary.token, ...prev].slice(0, 10));
            setProfile(p);
            setCart([]);
            setCheckout(false);
            setConfirmed(summary);
          }}
        />
      )}

      {confirmed && (
        <OrderConfirmedModal
          store={store}
          order={confirmed}
          onToast={setToast}
          onTrack={() => {
            setConfirmed(null);
            setTab("pedidos");
            refresh();
          }}
        />
      )}
    </div>
  );
}

function ProductSheet({ product: p, disabled, onClose, onConfirm }: {
  product: Product; disabled: boolean; onClose: () => void; onConfirm: (vas: boolean, qty: number) => void;
}) {
  const hasVasilhame = Number(p.vasilhame_price) > 0;
  const [vas, setVas] = useState(false);
  const [qty, setQty] = useState(1);
  const total = (p.price + (hasVasilhame && vas ? p.vasilhame_price : 0)) * qty;
  const Opt = ({ on, icon: Icon, title, sub, price, click }: { on: boolean; icon: typeof RefreshCw; title: string; sub: string; price: number; click: () => void }) => (
    <button type="button" onClick={click} className={`flex w-full items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition ${on ? "border-[#0099DB] bg-sky-50/70" : "border-slate-200 bg-white"}`}>
      <span className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${on ? "bg-[#0099DB] text-white" : "bg-slate-100 text-slate-500"}`}><Icon className="h-4 w-4" /></span>
        <span><span className="block text-sm font-bold text-[#06266F]">{title}</span><span className="block text-xs text-slate-500">{sub}</span></span>
      </span>
      <span className="shrink-0 font-display text-base font-extrabold text-[#06266F]">{brl(price)}</span>
    </button>
  );
  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4" onClick={onClose}>
      <div className="animate-sheet flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-md sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative flex items-center gap-4 border-b border-sky-100 bg-[#F4F9FD] px-6 pb-4 pt-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image_url} alt={p.name} className="h-24 w-24 shrink-0 rounded-2xl bg-white object-contain p-1.5 shadow-sm" />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-xl font-extrabold text-[#06266F]">{p.name}</h3>
            <p className="text-xs font-semibold text-sky-700">{p.volume}</p>
            <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{p.description}</p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-slate-500"><X className="h-4 w-4" /></button>
        </div>
        <div className="space-y-4 overflow-y-auto p-5">
          {hasVasilhame && (
            <>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Como deseja receber?</p>
              <div className="space-y-2.5">
                <Opt on={!vas} icon={RefreshCw} title="Somente Recarga (Troca)" sub="Você entrega seu galão vazio" price={p.price} click={() => setVas(false)} />
                <Opt on={vas} icon={PackagePlus} title="Galão Completo (Com Vasilhame)" sub={`Não tenho vasilhame (+ ${brl(p.vasilhame_price)})`} price={p.price + p.vasilhame_price} click={() => setVas(true)} />
              </div>
            </>
          )}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50 p-3.5">
            <span className="text-sm font-bold text-[#06266F]">Quantidade</span>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#06266F]"><Minus className="h-4 w-4" /></button>
              <span className="w-6 text-center font-display text-lg font-extrabold text-[#06266F]">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(50, q + 1))} className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#06266F] text-white"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
        <div className="border-t border-slate-100 p-4">
          <button disabled={disabled} onClick={() => onConfirm(hasVasilhame && vas, qty)} className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#06266F] to-[#0086C9] px-5 py-3.5 text-white shadow-lg disabled:opacity-50">
            <span className="flex items-center gap-2 text-sm font-bold"><ShoppingBag className="h-4 w-4" /> Adicionar à sacola</span>
            <span className="font-display text-base font-extrabold">{brl(total)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Checkout({ store, cart, profile, onChangeQty, onClose, onDone }: {
  store: PublicStore; cart: CartLine[]; profile: Profile;
  onChangeQty: (id: string, vas: boolean, d: number) => void;
  onClose: () => void; onDone: (summary: ConfirmedOrderSummary, p: Profile) => void;
}) {
  const [form, setForm] = useState<Profile>(profile);
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [changeFor, setChangeFor] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const subtotal = cart.reduce((s, l) => s + lineUnit(l) * l.quantity, 0);
  const total = subtotal + store.deliveryFee;
  const set = (key: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });
  const input = "w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0099DB] focus:outline-none focus:ring-2 focus:ring-sky-100";

  useEffect(() => { if (cart.length === 0) onClose(); }, [cart.length, onClose]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedChange = payment === "dinheiro" && changeFor ? parseFloat(changeFor.replace(",", ".")) : null;
    if (parsedChange !== null && (Number.isNaN(parsedChange) || parsedChange < total)) {
      return setError(`O valor para troco deve ser maior que o total (${brl(total)}).`);
    }
    const scheduledFor = store.open ? "" : "Próximo turno de entrega";
    start(async () => {
      const res = await placeOrder({
        slug: store.slug,
        items: cart.map((l) => ({ productId: l.productId, includeVasilhame: l.includeVasilhame, quantity: l.quantity })),
        customer: form,
        paymentMethod: payment,
        changeFor: parsedChange,
        notes,
        scheduledFor,
        consent: consent as true,
      });
      if (!res.ok) return setError(res.error);
      onDone(
        {
          code: res.code,
          token: res.token,
          total: res.total,
          items: [...cart],
          customer: form,
          paymentMethod: payment,
          changeFor: parsedChange,
          notes,
          scheduledFor,
        },
        form
      );
    });
  };

  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4" onClick={onClose}>
      <div className="animate-sheet flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#F7FBFF] shadow-2xl sm:max-w-lg sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#06266F]">Finalizar Pedido</h2>
            <p className="text-xs text-slate-500">{store.businessName} · Entrega em {store.estimatedMinutes}</p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={submit} className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          {!store.open && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p><strong>Pedido agendado:</strong> a loja está com entregas pausadas e atenderá no próximo turno.</p>
            </div>
          )}

          <section className="space-y-3 rounded-2xl border border-sky-100 bg-white p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Sua sacola</h3>
            <div className="divide-y divide-slate-100">
              {cart.map((l) => (
                <div key={`${l.productId}-${l.includeVasilhame}`} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={l.image} alt={l.name} className="h-12 w-12 shrink-0 rounded-xl bg-[#F4F9FD] object-contain p-1" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#06266F]">{l.name}</p>
                    {l.vasilhame > 0 && (
                      <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${l.includeVasilhame ? "bg-amber-100 text-amber-800" : "bg-sky-50 text-sky-700"}`}>
                        {l.includeVasilhame ? "Com vasilhame" : "Recarga (troca)"}
                      </span>
                    )}
                    <p className="mt-1 text-xs font-extrabold text-[#06266F]">{brl(lineUnit(l) * l.quantity)}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => onChangeQty(l.productId, l.includeVasilhame, -1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-5 text-center text-sm font-bold text-[#06266F]">{l.quantity}</span>
                    <button type="button" onClick={() => onChangeQty(l.productId, l.includeVasilhame, 1)} className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#06266F] text-white"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-sky-100 bg-white p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500"><MapPin className="h-3.5 w-3.5 text-[#0099DB]" /> Endereço de entrega</h3>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input className={input} placeholder="Seu nome *" value={form.name} onChange={set("name")} autoComplete="name" required />
              <input className={input} placeholder="WhatsApp com DDD *" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" required />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <input className={`${input} col-span-2`} placeholder="Rua / Avenida *" value={form.street} onChange={set("street")} required />
              <input className={input} placeholder="Nº *" value={form.number} onChange={set("number")} required />
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input className={input} placeholder="Bairro *" value={form.neighborhood} onChange={set("neighborhood")} required />
              <input className={input} placeholder="Ponto de referência / Apto" value={form.reference} onChange={set("reference")} />
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-sky-100 bg-white p-4">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Pagamento</h3>
            <div className="grid grid-cols-2 gap-2">
              {([["pix", "Pix"], ["dinheiro", "Dinheiro"], ["cartao_debito", "Débito"], ["cartao_credito", "Crédito"]] as const).map(([id, label]) => (
                <button key={id} type="button" onClick={() => setPayment(id)}
                  className={`rounded-xl border-2 p-3 text-left text-xs font-bold text-[#06266F] ${payment === id ? "border-[#0099DB] bg-sky-50/70" : "border-slate-200 bg-white"}`}>
                  {label}
                </button>
              ))}
            </div>
            {payment === "dinheiro" && (
              <div className="space-y-2 rounded-xl border border-slate-200/70 bg-slate-50 p-3">
                <p className="text-xs font-bold text-[#06266F]">Precisa de troco para quanto?</p>
                <div className="flex flex-wrap gap-1.5">
                  {["", "20", "50", "100"].map((v) => (
                    <button key={v || "n"} type="button" onClick={() => setChangeFor(v)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${changeFor === v ? "border-[#06266F] bg-[#06266F] text-white" : "border-slate-200 bg-white text-slate-600"}`}>
                      {v ? `R$ ${v}` : "Não preciso"}
                    </button>
                  ))}
                  <input type="number" min={Math.ceil(total)} placeholder="Outro valor" value={changeFor} onChange={(e) => setChangeFor(e.target.value)} className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs" />
                </div>
              </div>
            )}
            <input className={input} placeholder="Observação (ex.: tocar interfone)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={200} />
          </section>

          <label className="flex items-start gap-2.5 text-xs text-slate-600">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5 h-4 w-4 rounded border-slate-300" />
            <span>Concordo em compartilhar meus dados (nome, telefone e endereço) com a loja para a entrega, conforme a <Link href="/privacidade" target="_blank" className="font-bold text-[#0086C9] underline">Política de Privacidade</Link>.</span>
          </label>

          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">{error}</div>}

          <button type="submit" disabled={pending} className="flex w-full items-center justify-between rounded-2xl bg-gradient-to-r from-[#06266F] to-[#0086C9] px-5 py-4 text-white shadow-lg disabled:opacity-60">
            <span className="flex items-center gap-2 text-sm font-bold">
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />} Confirmar Pedido
            </span>
            <span className="font-display text-base font-extrabold">{brl(total)}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

function Tracker({ orders, store, onRepeat, onToast, onStart }: {
  orders: PublicOrder[]; store: PublicStore; onRepeat: (o: PublicOrder) => void; onToast: (m: string) => void; onStart: () => void;
}) {
  const [copied, setCopied] = useState<string | null>(null);
  if (orders.length === 0) {
    return (
      <div className="rounded-3xl border border-sky-100 bg-white p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-50 text-[#0099DB]"><ShoppingBag className="h-8 w-8" /></div>
        <h3 className="mt-4 font-display text-lg font-bold text-[#06266F]">Você ainda não fez pedidos</h3>
        <p className="mx-auto mt-1 max-w-xs text-sm text-slate-500">Escolha seu galão e acompanhe cada etapa da entrega por aqui.</p>
        <button onClick={onStart} className="mt-5 rounded-xl bg-[#06266F] px-6 py-3 text-sm font-bold text-white">Ver cardápio</button>
      </div>
    );
  }
  const icons: Record<string, typeof Clock> = { novo: Clock, preparando: Package, em_entrega: Bike, entregue: CheckCircle2 };
  return (
    <div className="animate-fade space-y-4">
      <div className="px-1">
        <h2 className="font-display text-lg font-extrabold text-[#06266F]">Meus Pedidos</h2>
        <p className="text-xs text-slate-500">Atualiza automaticamente</p>
      </div>
      {orders.map((o) => {
        const step = STEPS.indexOf(o.status);
        const cancelled = o.status === "cancelado";
        const delivered = o.status === "entregue";
        return (
          <article key={o.token} className="overflow-hidden rounded-3xl border border-sky-100 bg-white shadow-sm">
            <div className={`flex items-center justify-between px-5 py-3.5 ${cancelled ? "bg-slate-100 text-slate-700" : delivered ? "bg-emerald-50 text-emerald-900" : "bg-gradient-to-r from-[#06266F] to-[#0086C9] text-white"}`}>
              <div>
                <span className="font-display text-base font-extrabold">Pedido #{o.code}</span>
                <span className="ml-2 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">{STATUS_LABELS[o.status]}</span>
              </div>
              <span className="font-display text-base font-extrabold">{brl(o.total)}</span>
            </div>
            <div className="space-y-4 p-5">
              {cancelled ? (
                <div className="flex items-center gap-2.5 rounded-2xl bg-rose-50 p-3 text-xs font-semibold text-rose-700"><XCircle className="h-4 w-4" /> Pedido cancelado pela loja.</div>
              ) : (
                <div className="grid grid-cols-4 gap-1">
                  {STEPS.map((s, i) => {
                    const Icon = icons[s];
                    const reached = i <= step;
                    return (
                      <div key={s} className="flex flex-col items-center text-center">
                        <div className={`flex h-9 w-9 items-center justify-center rounded-full ${reached ? (delivered ? "bg-emerald-600 text-white" : "bg-[#0099DB] text-white") : "bg-slate-100 text-slate-400"} ${i === step && !delivered ? "scale-105 ring-4 ring-sky-200" : ""}`}><Icon className="h-4 w-4" /></div>
                        <span className={`mt-1.5 text-[10px] font-bold leading-tight ${reached ? "text-[#06266F]" : "text-slate-400"}`}>{STATUS_LABELS[s]}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {o.payment_method === "pix" && !delivered && !cancelled && store.pixKey && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200/80 bg-sky-50 p-3.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">Pix{store.pixRecipient ? ` (${store.pixRecipient})` : ""}</p>
                    <p className="mt-0.5 truncate font-mono text-sm font-bold text-[#06266F]">{store.pixKey}</p>
                  </div>
                  <button type="button" onClick={async () => {
                    try { await navigator.clipboard.writeText(store.pixKey); setCopied(o.token); onToast("Chave Pix copiada!"); setTimeout(() => setCopied(null), 2500); }
                    catch { onToast(`Chave Pix: ${store.pixKey}`); }
                  }} className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#06266F] px-3 py-2 text-xs font-bold text-white">
                    {copied === o.token ? <><Check className="h-3.5 w-3.5" /> Copiado</> : <><Copy className="h-3.5 w-3.5" /> Copiar</>}
                  </button>
                </div>
              )}

              <div className="space-y-2 rounded-2xl bg-slate-50 p-3.5 text-xs">
                {o.items.map((it: OrderItem, i) => (
                  <div key={i} className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#06266F]">
                      {it.quantity}x {it.name}
                      {it.vasilhame_price > 0 && (
                        <span className="font-normal text-slate-500"> ({it.include_vasilhame ? "com vasilhame" : "recarga"})</span>
                      )}
                    </span>
                    <span className="font-bold text-slate-700">{brl((it.unit_price + (it.include_vasilhame ? it.vasilhame_price : 0)) * it.quantity)}</span>
                  </div>
                ))}
                <p className="border-t border-slate-200/80 pt-2 text-[11px] font-semibold text-slate-600">{PAYMENT_LABELS[o.payment_method]}{o.scheduled_for ? ` · Agendado: ${o.scheduled_for}` : ""}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a href={`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(`Olá! Sobre meu pedido #${o.code}.`)}`} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100">
                  <MessageCircle className="h-4 w-4" /> Falar com a loja
                </a>
                <button type="button" onClick={() => onRepeat(o)} className="flex items-center justify-center gap-1.5 rounded-xl bg-sky-50 px-3 py-2.5 text-xs font-bold text-[#06266F] hover:bg-sky-100">
                  <RotateCcw className="h-4 w-4" /> Pedir novamente
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function OrderConfirmedModal({ store, order, onToast, onTrack }: {
  store: PublicStore;
  order: ConfirmedOrderSummary;
  onToast: (m: string) => void;
  onTrack: () => void;
}) {
  const [copiedPix, setCopiedPix] = useState(false);

  const summaryText = useMemo(() => {
    const itemLines = order.items.map((l) => {
      const tag = l.vasilhame > 0 ? (l.includeVasilhame ? " (com vasilhame)" : " (recarga)") : "";
      return `• ${l.quantity}x ${l.name}${tag} — ${brl(lineUnit(l) * l.quantity)}`;
    });
    const payLine =
      order.paymentMethod === "dinheiro" && order.changeFor
        ? `${PAYMENT_LABELS[order.paymentMethod]} (Troco para ${brl(order.changeFor)})`
        : PAYMENT_LABELS[order.paymentMethod];
    return [
      `✅ *PEDIDO #${order.code} CONFIRMADO — ${store.name}*`,
      "",
      ...itemLines,
      "",
      store.deliveryFee > 0 ? `Entrega: ${brl(store.deliveryFee)}` : "Entrega: Grátis",
      `*Total: ${brl(order.total)}*`,
      `Pagamento: ${payLine}`,
      ...(order.scheduledFor ? [`Agendamento: ${order.scheduledFor}`] : []),
      "",
      `Cliente: ${order.customer.name}`,
      `Endereço: ${order.customer.street}, nº ${order.customer.number} — ${order.customer.neighborhood}`,
      ...(order.customer.reference ? [`Referência: ${order.customer.reference}`] : []),
      ...(order.notes ? [`Obs.: ${order.notes}`] : []),
    ].join("\n");
  }, [order, store]);

  return (
    <div className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="animate-sheet flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-w-md sm:rounded-3xl">
        <div className="bg-gradient-to-br from-emerald-600 to-emerald-500 px-6 py-5 text-center text-white">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/20">
            <CheckCircle2 className="h-7 w-7 text-white" />
          </div>
          <h2 className="mt-2 font-display text-xl font-extrabold">Pedido #{order.code} confirmado!</h2>
          <p className="mt-0.5 text-xs text-emerald-50">
            Recebemos seu pedido em {store.name}. Previsão: {store.estimatedMinutes}.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="space-y-2 rounded-2xl border border-sky-100 bg-[#F7FBFF] p-4 text-xs">
            <p className="font-extrabold uppercase tracking-wider text-slate-500">Resumo do pedido</p>
            {order.items.map((l, i) => (
              <div key={i} className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#06266F]">
                  {l.quantity}x {l.name}
                  {l.vasilhame > 0 && (
                    <span className="font-normal text-slate-500"> ({l.includeVasilhame ? "com vasilhame" : "recarga"})</span>
                  )}
                </span>
                <span className="font-bold text-slate-700">{brl(lineUnit(l) * l.quantity)}</span>
              </div>
            ))}
            <div className="border-t border-sky-100 pt-2 flex items-center justify-between">
              <span className="text-slate-500">Entrega</span>
              <span className="font-bold text-emerald-700">{store.deliveryFee === 0 ? "Grátis" : brl(store.deliveryFee)}</span>
            </div>
            <div className="flex items-center justify-between text-sm font-extrabold text-[#06266F]">
              <span>Total</span>
              <span>{brl(order.total)}</span>
            </div>
          </div>

          <div className="space-y-1 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-bold text-[#06266F]">{order.customer.name} · {order.customer.phone}</p>
            <p>{order.customer.street}, nº {order.customer.number} — {order.customer.neighborhood}</p>
            {order.customer.reference && <p className="text-slate-500">Ref.: {order.customer.reference}</p>}
            <p className="pt-1 font-semibold text-slate-700">
              Pagamento: {PAYMENT_LABELS[order.paymentMethod]}
              {order.changeFor ? ` (troco p/ ${brl(order.changeFor)})` : ""}
            </p>
          </div>

          {order.paymentMethod === "pix" && store.pixKey && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50 p-3.5">
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">
                  Chave Pix{store.pixRecipient ? ` (${store.pixRecipient})` : ""}
                </p>
                <p className="mt-0.5 truncate font-mono text-sm font-bold text-[#06266F]">{store.pixKey}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(store.pixKey);
                    setCopiedPix(true);
                    onToast("Chave Pix copiada!");
                    setTimeout(() => setCopiedPix(false), 2500);
                  } catch {
                    onToast(`Chave Pix: ${store.pixKey}`);
                  }
                }}
                className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#06266F] px-3 py-2 text-xs font-bold text-white"
              >
                {copiedPix ? <><Check className="h-3.5 w-3.5" /> Copiado</> : <><Copy className="h-3.5 w-3.5" /> Copiar</>}
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(summaryText.replace(/\*/g, ""));
                  onToast("Resumo copiado!");
                } catch {
                  onToast("Não foi possível copiar.");
                }
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-[#06266F] hover:bg-slate-50"
            >
              <Copy className="h-4 w-4" /> Copiar resumo
            </button>
            <a
              href={`https://wa.me/${store.whatsapp}?text=${encodeURIComponent(summaryText)}`}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <MessageCircle className="h-4 w-4" /> Enviar no Zap
            </a>
          </div>
        </div>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={onTrack}
            className="w-full rounded-2xl bg-[#06266F] py-3.5 text-sm font-extrabold text-white hover:bg-[#0B3C96]"
          >
            Acompanhar meu pedido
          </button>
        </div>
      </div>
    </div>
  );
}
