import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Package,
  Bike,
  Copy,
  Check,
  MessageCircle,
  RotateCcw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { Order, OrderStatus } from '../../types';
import { formatCurrency, formatTimeAgo } from '../../utils/schedule';
import { buildCustomerOrderWhatsAppUrl, PAYMENT_LABELS } from '../../utils/whatsapp';

interface OrderTrackerProps {
  onRepeatOrder: (order: Order) => void;
  onStartOrdering: () => void;
}

const STEPS: { key: OrderStatus; label: string; short: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'novo', label: 'Recebido', short: 'Recebido', icon: Clock },
  { key: 'preparando', label: 'Separando', short: 'Separando', icon: Package },
  { key: 'em_entrega', label: 'Saiu p/ Entrega', short: 'A caminho', icon: Bike },
  { key: 'entregue', label: 'Entregue', short: 'Entregue', icon: CheckCircle2 },
];

const STATUS_INDEX: Record<OrderStatus, number> = {
  novo: 0,
  preparando: 1,
  em_entrega: 2,
  entregue: 3,
  cancelado: -1,
};

export const OrderTracker: React.FC<OrderTrackerProps> = ({
  onRepeatOrder,
  onStartOrdering,
}) => {
  const { orders, myOrderIds, settings, showToast } = useAppStore();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const myOrders = orders.filter((o) => myOrderIds.includes(o.id));

  const copyPix = async (orderId: string) => {
    try {
      await navigator.clipboard.writeText(settings.pixKey);
      setCopiedId(orderId);
      showToast('Chave Pix copiada!');
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast(`Chave Pix: ${settings.pixKey}`);
    }
  };

  if (myOrders.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-sky-100 text-center shadow-xs">
        <div className="w-16 h-16 rounded-2xl bg-sky-50 text-[#0099DB] flex items-center justify-center mx-auto">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h3 className="font-display font-bold text-lg text-[#06266F] mt-4">
          Você ainda não fez pedidos
        </h3>
        <p className="text-sm text-slate-500 mt-1 max-w-xs mx-auto">
          Escolha seu galão de 20L e acompanhe cada etapa da entrega em tempo real por aqui.
        </p>
        <button
          onClick={onStartOrdering}
          className="mt-5 bg-[#06266F] hover:bg-[#09328E] text-white font-bold text-sm px-6 py-3 rounded-xl transition cursor-pointer"
        >
          Ver galões disponíveis
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="font-display text-lg font-extrabold text-[#06266F]">
            Meus Pedidos
          </h2>
          <p className="text-xs text-slate-500">
            Atualização em tempo real conforme o Mercadinho despacha sua água
          </p>
        </div>
      </div>

      {myOrders.map((order) => {
        const currentStep = STATUS_INDEX[order.status];
        const isCancelled = order.status === 'cancelado';
        const isDelivered = order.status === 'entregue';

        return (
          <article
            key={order.id}
            className="bg-white rounded-3xl border border-sky-100 shadow-sm overflow-hidden"
          >
            {/* Top Status Strip */}
            <div
              className={`px-5 py-3.5 flex items-center justify-between gap-2 ${
                isCancelled
                  ? 'bg-slate-100 text-slate-700'
                  : isDelivered
                  ? 'bg-emerald-50 text-emerald-900'
                  : 'bg-gradient-to-r from-[#06266F] to-[#0086C9] text-white'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-extrabold text-base">
                    Pedido {order.code}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      isCancelled
                        ? 'bg-slate-200 text-slate-700'
                        : isDelivered
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/20 text-white'
                    }`}
                  >
                    {isCancelled
                      ? 'Cancelado'
                      : STEPS[currentStep]?.label ?? 'Em andamento'}
                  </span>
                </div>
                <p
                  className={`text-[11px] mt-0.5 ${
                    isCancelled || isDelivered ? 'opacity-75' : 'text-sky-100'
                  }`}
                >
                  Realizado {formatTimeAgo(order.createdAt)}
                  {order.scheduledFor ? ` · Agendado: ${order.scheduledFor}` : ''}
                </p>
              </div>
              <span className="font-display font-extrabold text-base">
                {formatCurrency(order.total)}
              </span>
            </div>

            <div className="p-5 space-y-4">
              {/* Live Stepper */}
              {isCancelled ? (
                <div className="flex items-center gap-2.5 text-rose-700 bg-rose-50 rounded-2xl p-3 text-xs font-semibold">
                  <XCircle className="w-4 h-4 shrink-0" />
                  Pedido cancelado. Caso precise, você pode fazer um novo pedido abaixo.
                </div>
              ) : (
                <div className="relative pt-1 pb-2">
                  <div className="grid grid-cols-4 gap-1 relative z-10">
                    {STEPS.map((step, idx) => {
                      const Icon = step.icon;
                      const reached = idx <= currentStep;
                      const isCurrent = idx === currentStep && !isDelivered;
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${
                              reached
                                ? isDelivered
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'bg-[#0099DB] text-white shadow-md shadow-sky-500/30'
                                : 'bg-slate-100 text-slate-400'
                            } ${isCurrent ? 'ring-4 ring-sky-200 scale-105' : ''}`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span
                            className={`text-[10px] font-bold mt-1.5 leading-tight ${
                              reached ? 'text-[#06266F]' : 'text-slate-400'
                            }`}
                          >
                            {step.short}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pix Copy Box */}
              {order.paymentMethod === 'pix' && !isDelivered && !isCancelled && (
                <div className="bg-sky-50 border border-sky-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">
                      Pague via Pix ({settings.pixRecipient})
                    </p>
                    <p className="text-sm font-mono font-bold text-[#06266F] truncate mt-0.5">
                      {settings.pixKey}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPix(order.id)}
                    className="shrink-0 bg-[#06266F] hover:bg-[#09328E] text-white text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                  >
                    {copiedId === order.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copiar
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Order Items */}
              <div className="bg-slate-50 rounded-2xl p-3.5 space-y-2 text-xs">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#06266F]">
                      {item.quantity}x {item.productName}{' '}
                      <span className="text-slate-500 font-normal">
                        ({item.includeVasilhame ? 'com vasilhame' : 'recarga'})
                      </span>
                    </span>
                    <span className="font-bold text-slate-700">
                      {formatCurrency(
                        (item.unitPrice +
                          (item.includeVasilhame ? item.vasilhamePrice : 0)) *
                          item.quantity
                      )}
                    </span>
                  </div>
                ))}
                <div className="border-t border-slate-200/80 pt-2 text-[11px] text-slate-500 flex flex-wrap justify-between gap-1">
                  <span>
                    {order.customer.street}, nº {order.customer.number} —{' '}
                    {order.customer.neighborhood}
                  </span>
                  <span className="font-semibold text-slate-700">
                    {PAYMENT_LABELS[order.paymentMethod]}
                    {order.changeFor ? ` (troco p/ ${formatCurrency(order.changeFor)})` : ''}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={buildCustomerOrderWhatsAppUrl(order, settings)}
                  target="_blank"
                  rel="noreferrer"
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enviar no Zap
                </a>
                <button
                  type="button"
                  onClick={() => onRepeatOrder(order)}
                  className="bg-sky-50 hover:bg-sky-100 text-[#06266F] font-bold text-xs py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Pedir novamente
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
