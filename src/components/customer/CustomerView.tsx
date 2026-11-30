import React, { useMemo, useState } from 'react';
import {
  Bike,
  Clock,
  Droplets,
  Home,
  Instagram,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Wallet,
  ClipboardList,
  Info,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { Order, Product } from '../../types';
import {
  DELIVERY_SCHEDULE,
  formatCurrency,
  getStoreOpenState,
} from '../../utils/schedule';
import { BrandSeal } from '../shared/BrandSeal';
import { InstallBanner } from './InstallBanner';
import { ProductModal } from './ProductModal';
import { CheckoutSheet } from './CheckoutSheet';
import { OrderTracker } from './OrderTracker';

type CustomerTab = 'catalogo' | 'pedidos' | 'horarios';

export const CustomerView: React.FC = () => {
  const {
    products,
    orders,
    myOrderIds,
    settings,
    cart,
    addToCart,
    updateCartQuantity,
    loadOrderIntoCart,
    showToast,
  } = useAppStore();

  const [tab, setTab] = useState<CustomerTab>('catalogo');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const openState = useMemo(() => getStoreOpenState(settings), [settings]);

  const myOrders = useMemo(
    () => orders.filter((o) => myOrderIds.includes(o.id)),
    [orders, myOrderIds]
  );

  const activeOrderCount = useMemo(
    () =>
      myOrders.filter((o) => o.status !== 'entregue' && o.status !== 'cancelado').length,
    [myOrders]
  );

  const lastOrder = myOrders[0] ?? null;

  const cartStats = useMemo(() => {
    const count = cart.reduce((sum, i) => sum + i.quantity, 0);
    const total = cart.reduce(
      (sum, i) =>
        sum + (i.unitPrice + (i.includeVasilhame ? i.vasilhamePrice : 0)) * i.quantity,
      0
    );
    return { count, total };
  }, [cart]);

  const getRefillQtyInCart = (productId: string) =>
    cart.find((i) => i.productId === productId && !i.includeVasilhame)?.quantity ?? 0;

  const handleQuickRepeat = (order: Order) => {
    loadOrderIntoCart(order);
    setCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen pb-28 sm:pb-24">
      {/* Main Mobile-First Container */}
      <div className="max-w-3xl mx-auto px-3.5 sm:px-6 pt-3 sm:pt-5 space-y-5">
        {/* Hero Header */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#06266F] via-[#0B3C96] to-[#0099DB] text-white p-5 sm:p-6 shadow-xl shadow-sky-900/20">
          {/* Decorative water bubbles */}
          <div className="pointer-events-none absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -left-8 -bottom-12 w-36 h-36 rounded-full bg-sky-300/20 blur-xl" />

          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <BrandSeal size="md" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-sky-200">
                  {settings.businessName}
                </p>
                <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                  {settings.name}
                </h1>
              </div>
            </div>

            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              aria-label="Falar no WhatsApp"
              className="shrink-0 bg-emerald-500 hover:bg-emerald-400 active:scale-95 transition text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">Zap</span>
            </a>
          </div>

          <p className="relative z-10 text-xs sm:text-sm text-sky-100 font-medium mt-3">
            {settings.tagline}
          </p>

          {/* Status & Delivery Pill Bar */}
          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('horarios')}
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full backdrop-blur-md transition cursor-pointer ${
                openState.isOpen
                  ? 'bg-emerald-400/20 text-emerald-100 ring-1 ring-emerald-300/40'
                  : 'bg-amber-400/20 text-amber-100 ring-1 ring-amber-300/40'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  openState.isOpen ? 'bg-emerald-300 animate-pulse' : 'bg-amber-300'
                }`}
              />
              {openState.headline}
            </button>

            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/15 text-white">
              <Bike className="w-3.5 h-3.5 text-sky-200" />
              {settings.deliveryFee === 0
                ? `Entrega grátis · ${settings.estimatedMinutes}`
                : `Entrega ${formatCurrency(settings.deliveryFee)} · ${settings.estimatedMinutes}`}
            </span>
          </div>
        </header>

        {/* TAB 1: CATÁLOGO */}
        {tab === 'catalogo' && (
          <div className="space-y-5 animate-fade">
            <InstallBanner />

            {/* Repeat Last Order Shortcut */}
            {lastOrder && (
              <section className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0099DB] flex items-center justify-center shrink-0">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                      Pedir novamente em 1 toque
                    </p>
                    <p className="text-xs sm:text-sm font-bold text-[#06266F] truncate">
                      {lastOrder.items
                        .map((i) => `${i.quantity}x ${i.productName}`)
                        .join(' + ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleQuickRepeat(lastOrder)}
                  className="shrink-0 bg-[#06266F] hover:bg-[#09328E] active:scale-95 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1 cursor-pointer"
                >
                  Repetir
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </section>
            )}

            {/* Catalog Section */}
            <section className="space-y-3">
              <div className="flex items-end justify-between px-1">
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0086C9]">
                    <Droplets className="w-3.5 h-3.5" /> Galão 20 Litros
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#06266F]">
                    Escolha sua Água Mineral
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  Toque para opção c/ vasilhame
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                {activeProducts.map((product) => {
                  const qtyInCart = getRefillQtyInCart(product.id);
                  return (
                    <div
                      key={product.id}
                      className="group bg-white rounded-3xl border border-sky-100/90 shadow-xs hover:shadow-md hover:border-sky-200 transition overflow-hidden flex flex-col"
                    >
                      {/* Image area */}
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(product)}
                        className="relative bg-[#F4F9FD] p-3 pt-4 flex items-center justify-center aspect-square cursor-pointer"
                      >
                        {product.badge && (
                          <span className="absolute top-2.5 left-2.5 z-10 text-[10px] font-extrabold uppercase tracking-wide bg-white/95 text-[#06266F] px-2.5 py-0.5 rounded-full shadow-xs border border-sky-100">
                            {product.badge}
                          </span>
                        )}
                        <img
                          src={product.image}
                          alt={`Galão ${product.name} ${product.volume}`}
                          className="w-full h-full object-contain group-hover:scale-105 transition duration-300"
                        />
                      </button>

                      {/* Info area */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between">
                        <div
                          onClick={() => setSelectedProduct(product)}
                          className="cursor-pointer"
                        >
                          <h3 className="font-display font-extrabold text-base text-[#06266F] leading-tight">
                            {product.name}
                          </h3>
                          <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                            {product.volume} · Recarga
                          </p>
                        </div>

                        <div className="mt-3 space-y-2">
                          <div className="flex items-baseline justify-between">
                            <span className="font-display font-extrabold text-xl text-[#06266F]">
                              {formatCurrency(product.price)}
                            </span>
                          </div>

                          {qtyInCart === 0 ? (
                            <button
                              type="button"
                              onClick={() => {
                                addToCart(product, false, 1);
                                showToast(`${product.name} 20L adicionado à sacola!`);
                              }}
                              className="w-full bg-[#06266F] hover:bg-[#0086C9] active:scale-95 text-white font-bold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Adicionar
                            </button>
                          ) : (
                            <div className="flex items-center justify-between bg-sky-50 border border-sky-200 rounded-xl p-1">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.id, false, -1)}
                                className="w-8 h-7 rounded-lg bg-white text-[#06266F] flex items-center justify-center shadow-xs hover:bg-sky-100 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="font-display font-extrabold text-sm text-[#06266F]">
                                {qtyInCart}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.id, false, 1)}
                                className="w-8 h-7 rounded-lg bg-[#06266F] text-white flex items-center justify-center hover:bg-[#0086C9] cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => setSelectedProduct(product)}
                            className="w-full text-[11px] font-semibold text-sky-700 hover:text-[#06266F] text-center py-0.5 cursor-pointer"
                          >
                            Precisa do vasilhame?
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Trust Pillars (Straight from the client's flyer!) */}
            <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                {
                  icon: ShieldCheck,
                  title: 'Qualidade que você confia',
                  desc: 'Garrafões lacrados, higienizados e dentro da validade.',
                },
                {
                  icon: Wallet,
                  title: 'Preço que cabe no bolso',
                  desc: 'As melhores marcas a partir de R$ 7,00 no galão 20L.',
                },
                {
                  icon: Home,
                  title: 'Praticidade pra família',
                  desc: 'Faça seu pedido que entregamos direto na sua residência.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white rounded-2xl p-3.5 border border-sky-100 flex sm:flex-col items-center sm:items-start gap-3"
                  >
                    <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0086C9] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold text-[#06266F]">{item.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {/* TAB 2: MEUS PEDIDOS */}
        {tab === 'pedidos' && (
          <div className="animate-fade">
            <OrderTracker
              onRepeatOrder={handleQuickRepeat}
              onStartOrdering={() => setTab('catalogo')}
            />
          </div>
        )}

        {/* TAB 3: HORÁRIOS & CONTATO */}
        {tab === 'horarios' && (
          <div className="space-y-4 animate-fade">
            <section className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-[#0086C9] flex items-center justify-center">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-display font-extrabold text-lg text-[#06266F]">
                      Horário de Entrega
                    </h2>
                    <p className="text-xs text-slate-500">{openState.detail}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    openState.isOpen
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {openState.isOpen ? 'Aberto' : 'Fechado'}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {DELIVERY_SCHEDULE.map((row) => (
                  <div
                    key={row.label}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                  >
                    <span className="text-sm font-bold text-[#06266F]">{row.label}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {row.shifts.map((shift, idx) => (
                        <span
                          key={idx}
                          className="text-xs font-semibold bg-[#F2F8FC] text-[#06266F] px-3 py-1 rounded-lg border border-sky-100"
                        >
                          {shift.start.replace(':', 'h')} às {shift.end.replace(':', 'h')}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-3">
              <h3 className="font-display font-extrabold text-base text-[#06266F]">
                Fale com o {settings.businessName}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={`https://wa.me/${settings.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl p-3.5 flex items-center gap-3 transition"
                >
                  <MessageCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Pedidos via Zap</p>
                    <p className="text-sm font-extrabold">{settings.whatsappDisplay}</p>
                  </div>
                </a>

                <a
                  href={`tel:${settings.whatsapp}`}
                  className="bg-[#06266F] hover:bg-[#09328E] text-white rounded-2xl p-3.5 flex items-center gap-3 transition"
                >
                  <Phone className="w-5 h-5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold">Telefone / Disk Água</p>
                    <p className="text-sm font-extrabold">{settings.whatsappDisplay}</p>
                  </div>
                </a>
              </div>

              <a
                href={`https://instagram.com/${settings.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="w-full bg-gradient-to-r from-fuchsia-600 via-pink-600 to-amber-500 text-white rounded-2xl p-3.5 flex items-center justify-between transition hover:brightness-105"
              >
                <div className="flex items-center gap-3">
                  <Instagram className="w-5 h-5" />
                  <div>
                    <p className="text-xs font-semibold opacity-90">Siga no Instagram</p>
                    <p className="text-sm font-extrabold">{settings.instagram}</p>
                  </div>
                </div>
                <Sparkles className="w-4 h-4 opacity-90" />
              </a>
            </section>
          </div>
        )}
      </div>

      {/* Floating Cart Summary Bar */}
      {cartStats.count > 0 && (
        <div className="fixed bottom-[72px] inset-x-0 z-30 px-3.5 sm:px-6 pointer-events-none">
          <div className="max-w-3xl mx-auto pointer-events-auto">
            <button
              type="button"
              onClick={() => setCheckoutOpen(true)}
              className="w-full bg-gradient-to-r from-[#06266F] to-[#0086C9] hover:brightness-110 active:scale-[0.99] transition text-white rounded-2xl px-4 py-3.5 shadow-xl shadow-sky-900/30 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-xl bg-white/20 font-display font-extrabold text-sm flex items-center justify-center">
                  {cartStats.count}
                </span>
                <span className="text-sm font-bold">Ver sacola e finalizar</span>
              </div>
              <span className="font-display font-extrabold text-base flex items-center gap-1">
                {formatCurrency(cartStats.total)}
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Bottom Tab Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-sky-100 px-4 py-2">
        <div className="max-w-3xl mx-auto grid grid-cols-3 gap-2">
          {(
            [
              { id: 'catalogo', label: 'Pedir Água', icon: Droplets },
              { id: 'pedidos', label: 'Meus Pedidos', icon: ClipboardList, badge: activeOrderCount },
              { id: 'horarios', label: 'Horários', icon: Info },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-[#06266F] bg-sky-50/90 font-extrabold'
                    : 'text-slate-500 hover:text-[#06266F] font-semibold'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${active ? 'text-[#0086C9]' : ''}`} />
                  {'badge' in item && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#C81E1E] text-white text-[10px] font-extrabold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className="text-[11px] mt-0.5">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product Options Modal */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={(product, includeVasilhame, quantity) => {
          addToCart(product, includeVasilhame, quantity);
          showToast(
            `${quantity}x ${product.name} (${includeVasilhame ? 'c/ vasilhame' : 'recarga'}) adicionado!`
          );
        }}
      />

      {/* Checkout Drawer */}
      <CheckoutSheet
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOrderPlaced={() => setTab('pedidos')}
      />
    </div>
  );
};
