import React, { useMemo, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  QrCode,
  RotateCcw,
  Settings,
  Store,
  Tag,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { Order, OrderStatus, Product } from '../../types';
import { formatCurrency, formatTimeAgo, getStoreOpenState } from '../../utils/schedule';
import { buildAdminStatusWhatsAppUrl, PAYMENT_LABELS } from '../../utils/whatsapp';
import { BrandSeal } from '../shared/BrandSeal';

type AdminTab = 'pedidos' | 'catalogo' | 'config';
type OrderFilter = 'todos' | 'ativos' | 'novo' | 'entregue';

const STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; next?: OrderStatus; nextLabel?: string }
> = {
  novo: {
    label: 'Novo Pedido',
    badgeClass: 'bg-amber-100 text-amber-900 ring-1 ring-amber-300',
    next: 'preparando',
    nextLabel: 'Aceitar e Separar',
  },
  preparando: {
    label: 'Separando',
    badgeClass: 'bg-indigo-100 text-indigo-900 ring-1 ring-indigo-200',
    next: 'em_entrega',
    nextLabel: 'Despachar Moto',
  },
  em_entrega: {
    label: 'Em Entrega',
    badgeClass: 'bg-sky-100 text-sky-900 ring-1 ring-sky-300',
    next: 'entregue',
    nextLabel: 'Marcar Entregue',
  },
  entregue: {
    label: 'Entregue',
    badgeClass: 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200',
  },
  cancelado: {
    label: 'Cancelado',
    badgeClass: 'bg-slate-200 text-slate-600',
  },
};

export const AdminView: React.FC = () => {
  const {
    orders,
    products,
    settings,
    updateOrderStatus,
    updateProduct,
    addProduct,
    updateSettings,
    resetDemoData,
    showToast,
  } = useAppStore();

  const [tab, setTab] = useState<AdminTab>('pedidos');
  const [filter, setFilter] = useState<OrderFilter>('todos');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdVolume, setNewProdVolume] = useState('20 Litros');
  const [newProdPrice, setNewProdPrice] = useState('10.00');
  const [newProdVasilhame, setNewProdVasilhame] = useState('22.00');

  const openState = useMemo(() => getStoreOpenState(settings), [settings]);

  const metrics = useMemo(() => {
    const valid = orders.filter((o) => o.status !== 'cancelado');
    const novos = orders.filter((o) => o.status === 'novo').length;
    const emEntrega = orders.filter(
      (o) => o.status === 'preparando' || o.status === 'em_entrega'
    ).length;
    const galoes = valid.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
      0
    );
    const revenue = valid.reduce((sum, o) => sum + o.total, 0);
    return { novos, emEntrega, galoes, revenue, totalOrders: valid.length };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'todos') return true;
      if (filter === 'novo') return o.status === 'novo';
      if (filter === 'ativos')
        return o.status === 'novo' || o.status === 'preparando' || o.status === 'em_entrega';
      if (filter === 'entregue') return o.status === 'entregue';
      return true;
    });
  }, [orders, filter]);

  const handleAdvanceStatus = (order: Order) => {
    const next = STATUS_META[order.status].next;
    if (!next) return;
    updateOrderStatus(order.id, next);
    showToast(`Pedido ${order.code} → ${STATUS_META[next].label}`);
  };

  const handleCreateProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(newProdPrice.replace(',', '.'));
    const vasilhamePrice = parseFloat(newProdVasilhame.replace(',', '.'));
    if (!newProdName.trim() || Number.isNaN(price)) return;

    addProduct({
      name: newProdName.trim(),
      volume: newProdVolume.trim() || '20 Litros',
      price,
      vasilhamePrice: Number.isNaN(vasilhamePrice) ? 22 : vasilhamePrice,
      description: 'Produto adicionado pelo painel da loja.',
      badge: 'Novidade',
      image: '/images/galao-ouro-branco.jpg',
      accentColor: '#0086C9',
      active: true,
    });

    setNewProdName('');
    setNewProdVolume('20 Litros');
    setNewProdPrice('10.00');
    setNewProdVasilhame('22.00');
    setShowAddForm(false);
  };

  return (
    <div className="min-h-screen bg-[#EEF5FA] pb-16">
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 space-y-5">
        {/* Admin Header */}
        <header className="bg-[#06266F] text-white rounded-3xl p-5 shadow-lg shadow-sky-950/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BrandSeal size="md" />
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-sky-300">
                <Store className="w-3.5 h-3.5" /> Painel Administrativo
              </span>
              <h1 className="font-display text-lg sm:text-xl font-extrabold leading-tight">
                {settings.businessName}
              </h1>
              <p className="text-xs text-sky-200/90 mt-0.5">{openState.headline} · {openState.detail}</p>
            </div>
          </div>

          {/* Quick Open/Close Switch */}
          <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-2xl self-start sm:self-center">
            {(
              [
                { id: 'open', label: 'Aberto' },
                { id: 'auto', label: 'Horário' },
                { id: 'closed', label: 'Pausado' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => {
                  updateSettings({ statusMode: mode.id });
                  showToast(`Status da loja alterado para: ${mode.label}`);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  settings.statusMode === mode.id
                    ? mode.id === 'closed'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'bg-white text-[#06266F] shadow-xs'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </header>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Novos na Fila</span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#06266F] mt-2">
              {metrics.novos}
            </p>
            <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
              {metrics.novos > 0 ? 'Aguardando aceite' : 'Tudo em dia'}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Em Rota / Sep.</span>
              <Bike className="w-4 h-4 text-[#0099DB]" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#06266F] mt-2">
              {metrics.emEntrega}
            </p>
            <p className="text-[11px] text-sky-700 font-semibold mt-0.5">
              Entregas ativas agora
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Galões Hoje</span>
              <Droplets className="w-4 h-4 text-sky-600" />
            </div>
            <p className="font-display text-2xl font-extrabold text-[#06266F] mt-2">
              {metrics.galoes}
            </p>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">
              em {metrics.totalOrders} pedidos
            </p>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>Faturamento</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="font-display text-2xl font-extrabold text-emerald-700 mt-2">
              {formatCurrency(metrics.revenue)}
            </p>
            <p className="text-[11px] text-emerald-700/80 font-medium mt-0.5">
              Resumo do dia
            </p>
          </div>
        </section>

        {/* Admin Sub-tabs */}
        <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-sky-100 shadow-xs overflow-x-auto">
          {(
            [
              {
                id: 'pedidos',
                label: 'Fila de Pedidos',
                icon: ClipboardList,
                badge: metrics.novos,
              },
              { id: 'catalogo', label: 'Preços & Catálogo', icon: Tag },
              { id: 'config', label: 'Loja & QR Code', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex-1 min-w-[130px] flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#06266F] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-[#06266F]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {'badge' in item && item.badge > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold flex items-center justify-center ${
                      active ? 'bg-amber-400 text-slate-950' : 'bg-[#C81E1E] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: LIVE ORDERS */}
        {tab === 'pedidos' && (
          <section className="space-y-4 animate-fade">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'todos', label: `Todos (${orders.length})` },
                    { id: 'ativos', label: 'Em Andamento' },
                    { id: 'novo', label: `Novos (${metrics.novos})` },
                    { id: 'entregue', label: 'Entregues' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      filter === f.id
                        ? 'bg-[#0086C9] text-white shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:border-sky-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Dica: abra o App do Cliente em outra aba para ver pedidos chegando ao vivo.
              </p>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-10 text-center border border-sky-100">
                <Package className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="font-bold text-slate-600 mt-3">Nenhum pedido neste filtro.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredOrders.map((order) => {
                  const meta = STATUS_META[order.status];
                  return (
                    <article
                      key={order.id}
                      className={`bg-white rounded-3xl p-5 border shadow-xs flex flex-col justify-between gap-4 transition ${
                        order.status === 'novo'
                          ? 'border-amber-300 ring-2 ring-amber-100'
                          : 'border-sky-100'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Order Header */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display font-extrabold text-lg text-[#06266F]">
                                {order.code}
                              </span>
                              <span
                                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${meta.badgeClass}`}
                              >
                                {meta.label}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {formatTimeAgo(order.createdAt)} ·{' '}
                              <span className="font-semibold text-slate-700">
                                {order.customer.name}
                              </span>
                            </p>
                          </div>
                          <span className="font-display font-extrabold text-lg text-[#06266F]">
                            {formatCurrency(order.total)}
                          </span>
                        </div>

                        {/* Items */}
                        <div className="bg-[#F4F9FD] rounded-2xl p-3 space-y-1.5">
                          {order.items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-extrabold text-[#06266F]">
                                  {item.quantity}x
                                </span>
                                <span className="font-bold text-slate-800 truncate">
                                  {item.productName}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                    item.includeVasilhame
                                      ? 'bg-amber-200/80 text-amber-950'
                                      : 'bg-sky-100 text-sky-800'
                                  }`}
                                >
                                  {item.includeVasilhame ? 'C/ Vasilhame' : 'Recarga'}
                                </span>
                              </div>
                              <span className="font-bold text-slate-700 shrink-0">
                                {formatCurrency(
                                  (item.unitPrice +
                                    (item.includeVasilhame ? item.vasilhamePrice : 0)) *
                                    item.quantity
                                )}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Address & Payment */}
                        <div className="space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-[#0099DB] shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-800">
                                {order.customer.street}, nº {order.customer.number} —{' '}
                                {order.customer.neighborhood}
                              </p>
                              {order.customer.reference && (
                                <p className="text-slate-500">Ref.: {order.customer.reference}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="bg-slate-100 text-slate-800 font-bold px-2.5 py-1 rounded-lg">
                              {PAYMENT_LABELS[order.paymentMethod]}
                            </span>
                            {order.changeFor && (
                              <span className="bg-amber-100 text-amber-900 font-extrabold px-2.5 py-1 rounded-lg">
                                Levar troco p/ {formatCurrency(order.changeFor)} (
                                {formatCurrency(order.changeFor - order.total)})
                              </span>
                            )}
                            {order.scheduledFor && (
                              <span className="bg-sky-100 text-sky-900 font-bold px-2.5 py-1 rounded-lg">
                                Agendado: {order.scheduledFor}
                              </span>
                            )}
                          </div>

                          {order.notes && (
                            <p className="bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2 text-slate-700 italic">
                              “{order.notes}”
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action Footer */}
                      <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                        {meta.next && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(order)}
                            className="flex-1 bg-[#06266F] hover:bg-[#0086C9] active:scale-[0.99] text-white font-bold text-xs py-2.5 px-4 rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {meta.nextLabel}
                          </button>
                        )}

                        <a
                          href={buildAdminStatusWhatsAppUrl(order, settings)}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs py-2.5 px-3.5 rounded-xl transition flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-4 h-4" />
                          Zap Cliente
                        </a>

                        {order.status !== 'entregue' && order.status !== 'cancelado' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateOrderStatus(order.id, 'cancelado');
                              showToast(`Pedido ${order.code} cancelado.`);
                            }}
                            title="Cancelar pedido"
                            className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: CATALOG & PRICE EDITOR */}
        {tab === 'catalogo' && (
          <section className="space-y-4 animate-fade">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-extrabold text-lg text-[#06266F]">
                  Produtos & Tabela de Preços
                </h2>
                <p className="text-xs text-slate-500">
                  Qualquer alteração de preço ou disponibilidade aparece na hora no app do cliente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm((v) => !v)}
                className="bg-[#06266F] hover:bg-[#0086C9] text-white text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Novo Produto
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={handleCreateProduct}
                className="bg-white rounded-3xl p-5 border-2 border-sky-200 shadow-sm space-y-3"
              >
                <h3 className="font-bold text-sm text-[#06266F]">Adicionar item ao catálogo</h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Nome (ex: Indaiá, Gás P13)"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#0099DB]"
                  />
                  <input
                    type="text"
                    placeholder="Tamanho (20 Litros)"
                    value={newProdVolume}
                    onChange={(e) => setNewProdVolume(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#0099DB]"
                  />
                  <input
                    type="number"
                    step="0.50"
                    required
                    placeholder="Preço R$"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-[#0099DB]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0086C9] text-white hover:bg-[#06266F] cursor-pointer"
                  >
                    Salvar no Catálogo
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {products.map((product) => (
                <ProductEditorCard
                  key={product.id}
                  product={product}
                  onUpdate={(patch) => {
                    updateProduct(product.id, patch);
                    showToast(`${product.name} atualizado!`);
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: SETTINGS & QR CODE */}
        {tab === 'config' && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-fade">
            <div className="bg-white rounded-3xl p-5 border border-sky-100 shadow-xs space-y-4">
              <h2 className="font-display font-extrabold text-base text-[#06266F]">
                Configurações do Delivery
              </h2>

              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    Chave Pix (exibida para o cliente no checkout)
                  </label>
                  <input
                    type="text"
                    value={settings.pixKey}
                    onChange={(e) => updateSettings({ pixKey: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0099DB]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      Taxa de Entrega (R$)
                    </label>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={settings.deliveryFee}
                      onChange={(e) =>
                        updateSettings({
                          deliveryFee: Math.max(0, parseFloat(e.target.value) || 0),
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600 block mb-1">
                      Tempo Estimado
                    </label>
                    <input
                      type="text"
                      value={settings.estimatedMinutes}
                      onChange={(e) => updateSettings({ estimatedMinutes: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB]"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 block mb-1">
                    WhatsApp da Loja (somente números com DDI 55)
                  </label>
                  <input
                    type="text"
                    value={settings.whatsapp}
                    onChange={(e) => updateSettings({ whatsapp: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:border-[#0099DB]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  Quer zerar os testes antes de apresentar ao cliente?
                </p>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="shrink-0 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Resetar Demo
                </button>
              </div>
            </div>

            {/* Promo QR Sticker Preview for the Client Presentation */}
            <div className="bg-gradient-to-br from-[#06266F] via-[#0B3C96] to-[#0099DB] text-white rounded-3xl p-6 shadow-md flex flex-col justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest bg-white/15 px-3 py-1 rounded-full">
                  <QrCode className="w-3.5 h-3.5" /> Ideia para Ímã de Geladeira / Rótulo
                </span>
                <h3 className="font-display text-lg font-extrabold mt-3">
                  Acabou a água? Peça em 2 toques!
                </h3>
                <p className="text-xs text-sky-100 mt-1 leading-relaxed">
                  Quando publicarmos o PWA no domínio final, esse adesivo com QR Code vai no
                  galão e no ímã de geladeira — o cliente aponta a câmera e já pede sem precisar
                  salvar contato.
                </p>
              </div>

              <div className="bg-white text-[#06266F] rounded-2xl p-4 flex items-center gap-4 shadow-lg">
                <div className="w-20 h-20 rounded-xl bg-[#F2F8FC] border-2 border-dashed border-sky-300 flex flex-col items-center justify-center shrink-0">
                  <QrCode className="w-11 h-11 text-[#06266F]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#C81E1E]">
                    {settings.businessName}
                  </p>
                  <p className="font-display font-extrabold text-base leading-tight">
                    {settings.name}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Aponte a câmera e peça sua água 20L
                  </p>
                  <p className="text-xs font-extrabold text-[#0086C9] mt-0.5">
                    Zap: {settings.whatsappDisplay}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

interface ProductEditorCardProps {
  product: Product;
  onUpdate: (patch: Partial<Product>) => void;
}

const ProductEditorCard: React.FC<ProductEditorCardProps> = ({ product, onUpdate }) => {
  const [priceStr, setPriceStr] = useState(product.price.toFixed(2));
  const [vasilhameStr, setVasilhameStr] = useState(product.vasilhamePrice.toFixed(2));

  const commitPrices = () => {
    const p = parseFloat(priceStr.replace(',', '.'));
    const v = parseFloat(vasilhameStr.replace(',', '.'));
    if (!Number.isNaN(p) && !Number.isNaN(v)) {
      if (p !== product.price || v !== product.vasilhamePrice) {
        onUpdate({ price: p, vasilhamePrice: v });
      }
    }
  };

  return (
    <div
      className={`bg-white rounded-3xl p-4 border shadow-xs flex gap-3.5 transition ${
        product.active ? 'border-sky-100' : 'border-slate-200 opacity-75'
      }`}
    >
      <img
        src={product.image}
        alt={product.name}
        className="w-20 h-20 rounded-2xl object-contain bg-[#F4F9FD] p-1.5 shrink-0"
      />
      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display font-extrabold text-base text-[#06266F] leading-tight">
              {product.name}
            </h3>
            <p className="text-[11px] text-slate-500">{product.volume}</p>
          </div>
          <button
            type="button"
            onClick={() => onUpdate({ active: !product.active })}
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition cursor-pointer ${
              product.active
                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
            }`}
          >
            {product.active ? 'Ativo na Loja' : 'Pausado'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block">
              Recarga (R$)
            </label>
            <input
              type="number"
              step="0.50"
              value={priceStr}
              onChange={(e) => setPriceStr(e.target.value)}
              onBlur={commitPrices}
              className="w-full mt-0.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-[#06266F] focus:outline-none focus:border-[#0099DB]"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500 block">
              + Vasilhame (R$)
            </label>
            <input
              type="number"
              step="1.00"
              value={vasilhameStr}
              onChange={(e) => setVasilhameStr(e.target.value)}
              onBlur={commitPrices}
              className="w-full mt-0.5 rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-[#0099DB]"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
