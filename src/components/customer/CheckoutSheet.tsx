import React, { useMemo, useState } from 'react';
import {
  X,
  Minus,
  Plus,
  Trash2,
  MapPin,
  CreditCard,
  Banknote,
  QrCode,
  Sparkles,
  Clock,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { useAppStore } from '../../store/AppContext';
import { CustomerProfile, Order, PaymentMethod } from '../../types';
import { formatCurrency, getStoreOpenState } from '../../utils/schedule';

interface CheckoutSheetProps {
  open: boolean;
  onClose: () => void;
  onOrderPlaced: (order: Order) => void;
}

export const CheckoutSheet: React.FC<CheckoutSheetProps> = ({
  open,
  onClose,
  onOrderPlaced,
}) => {
  const {
    cart,
    settings,
    customerProfile,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
  } = useAppStore();

  const [form, setForm] = useState<CustomerProfile>(() => ({
    name: customerProfile.name || '',
    phone: customerProfile.phone || '',
    street: customerProfile.street || '',
    number: customerProfile.number || '',
    neighborhood: customerProfile.neighborhood || '',
    reference: customerProfile.reference || '',
  }));

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [changeFor, setChangeFor] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const openState = useMemo(() => getStoreOpenState(settings), [settings]);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum +
          (item.unitPrice + (item.includeVasilhame ? item.vasilhamePrice : 0)) *
            item.quantity,
        0
      ),
    [cart]
  );

  const total = subtotal + settings.deliveryFee;

  if (!open) return null;

  const fillDemoCustomer = () => {
    setForm({
      name: 'João Pedro Mendes',
      phone: '(86) 99911-4422',
      street: 'Rua São Judas Tadeu',
      number: '245',
      neighborhood: 'São Cristóvão',
      reference: 'Casa de esquina, portão cinza',
    });
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (!form.name.trim() || !form.phone.trim() || !form.street.trim() || !form.number.trim() || !form.neighborhood.trim()) {
      setError('Preencha nome, WhatsApp e endereço completo para entregarmos direitinho.');
      return;
    }

    const parsedChange =
      paymentMethod === 'dinheiro' && changeFor.trim()
        ? parseFloat(changeFor.replace(',', '.'))
        : null;

    if (parsedChange !== null && !Number.isNaN(parsedChange) && parsedChange < total) {
      setError(`O valor para troco deve ser maior que o total (${formatCurrency(total)}).`);
      return;
    }

    setError(null);
    const created = placeOrder({
      customer: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        street: form.street.trim(),
        number: form.number.trim(),
        neighborhood: form.neighborhood.trim(),
        reference: form.reference.trim(),
      },
      paymentMethod,
      changeFor: parsedChange && !Number.isNaN(parsedChange) ? parsedChange : null,
      notes,
      scheduledFor: !openState.isOpen ? openState.nextShiftLabel : undefined,
    });

    onOrderPlaced(created);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade"
      onClick={onClose}
    >
      <div
        className="bg-[#F7FBFF] w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl animate-sheet max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div>
            <h2 className="font-display text-lg font-extrabold text-[#06266F]">
              Finalizar Pedido
            </h2>
            <p className="text-xs text-slate-500">
              {settings.businessName} · Entrega em {settings.estimatedMinutes}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar sacola"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-4 sm:p-5 space-y-5">
          {!openState.isOpen && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Pedido agendado para o próximo turno</p>
                <p className="text-amber-800/90 mt-0.5">
                  Estamos fora do horário de entrega agora ({openState.detail}). Seu pedido ficará na fila com prioridade!
                </p>
              </div>
            </div>
          )}

          {/* Items */}
          <section className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Sua Sacola ({cart.reduce((s, i) => s + i.quantity, 0)} un.)
              </h3>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {settings.deliveryFee === 0 ? 'Entrega Grátis' : `Taxa ${formatCurrency(settings.deliveryFee)}`}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {cart.map((item) => {
                const unitPrice =
                  item.unitPrice + (item.includeVasilhame ? item.vasilhamePrice : 0);
                return (
                  <div
                    key={`${item.productId}-${item.includeVasilhame}`}
                    className="py-3 first:pt-1 last:pb-0 flex items-center gap-3"
                  >
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="w-12 h-12 rounded-xl object-contain bg-[#F4F9FD] p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-[#06266F] truncate">
                        {item.productName}
                      </p>
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mt-0.5 ${
                          item.includeVasilhame
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-sky-50 text-sky-700'
                        }`}
                      >
                        {item.includeVasilhame ? 'Com vasilhame novo' : 'Recarga (troca)'}
                      </span>
                      <p className="text-xs font-extrabold text-[#06266F] mt-1">
                        {formatCurrency(unitPrice * item.quantity)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.includeVasilhame, -1)
                        }
                        className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
                      >
                        {item.quantity === 1 ? (
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        ) : (
                          <Minus className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <span className="w-5 text-center text-sm font-bold text-[#06266F]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(item.productId, item.includeVasilhame, 1)
                        }
                        className="w-7 h-7 rounded-lg bg-[#06266F] text-white flex items-center justify-center hover:bg-[#09328E] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Address */}
          <section className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0099DB]" />
                Endereço de Entrega
              </h3>
              <button
                type="button"
                onClick={fillDemoCustomer}
                className="text-[11px] font-bold text-[#0086C9] hover:text-[#06266F] flex items-center gap-1 bg-sky-50 px-2.5 py-1 rounded-full transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Preencher exemplo
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Seu nome *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
              <input
                type="tel"
                placeholder="WhatsApp (86) 9xxxx-xxxx *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Rua / Avenida *"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                className="col-span-2 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
              <input
                type="text"
                placeholder="Nº *"
                value={form.number}
                onChange={(e) => setForm({ ...form, number: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Bairro *"
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
              <input
                type="text"
                placeholder="Ponto de referência / Apto"
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
              />
            </div>
          </section>

          {/* Payment */}
          <section className="bg-white rounded-2xl p-4 border border-sky-100 shadow-xs space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Forma de Pagamento
            </h3>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'pix', label: 'Pix', sub: 'Chave na tela', icon: QrCode },
                  { id: 'dinheiro', label: 'Dinheiro', sub: 'Na entrega', icon: Banknote },
                  { id: 'cartao_debito', label: 'Débito', sub: 'Maquininha', icon: CreditCard },
                  { id: 'cartao_credito', label: 'Crédito', sub: 'Maquininha', icon: CreditCard },
                ] as const
              ).map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`p-3 rounded-xl border-2 text-left transition flex items-center gap-2.5 cursor-pointer ${
                      active
                        ? 'border-[#0099DB] bg-sky-50/70'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active ? 'bg-[#0099DB] text-white' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#06266F]">{opt.label}</p>
                      <p className="text-[10px] text-slate-500">{opt.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'dinheiro' && (
              <div className="bg-slate-50 rounded-xl p-3 space-y-2 border border-slate-200/70">
                <p className="text-xs font-bold text-[#06266F]">Precisa de troco para quanto?</p>
                <div className="flex flex-wrap gap-1.5">
                  {['', '20', '50', '100'].map((val) => (
                    <button
                      key={val || 'none'}
                      type="button"
                      onClick={() => setChangeFor(val)}
                      className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition cursor-pointer ${
                        changeFor === val
                          ? 'bg-[#06266F] text-white border-[#06266F]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      {val ? `R$ ${val}` : 'Não preciso'}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={Math.ceil(total)}
                    placeholder="Outro valor"
                    value={changeFor}
                    onChange={(e) => setChangeFor(e.target.value)}
                    className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs focus:outline-none focus:border-[#0099DB]"
                  />
                </div>
              </div>
            )}

            <input
              type="text"
              placeholder="Alguma observação? (ex: tocar interfone, deixar na portaria)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#0099DB] focus:ring-2 focus:ring-sky-100"
            />
          </section>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl px-3.5 py-2.5">
              {error}
            </div>
          )}

          <div className="pb-2">
            <button
              type="submit"
              disabled={cart.length === 0}
              className="w-full bg-gradient-to-r from-[#06266F] to-[#0086C9] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition text-white font-bold py-4 px-5 rounded-2xl shadow-lg shadow-sky-900/20 flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-2 text-sm">
                <CheckCircle2 className="w-5 h-5" />
                Confirmar Pedido
              </span>
              <span className="font-display font-extrabold text-base flex items-center gap-1">
                {formatCurrency(total)}
                <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
