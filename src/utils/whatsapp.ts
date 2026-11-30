import { Order, PaymentMethod, StoreSettings } from '../types';
import { formatCurrency } from './schedule';

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao_debito: 'Cartão de Débito (na entrega)',
  cartao_credito: 'Cartão de Crédito (na entrega)',
};

export function buildCustomerOrderWhatsAppUrl(order: Order, settings: StoreSettings): string {
  const itemLines = order.items
    .map((item) => {
      const mode = item.includeVasilhame ? 'COM vasilhame novo' : 'Recarga / troca';
      const lineTotal =
        (item.unitPrice + (item.includeVasilhame ? item.vasilhamePrice : 0)) * item.quantity;
      return `• ${item.quantity}x ${item.productName} (${mode}) — ${formatCurrency(lineTotal)}`;
    })
    .join('\n');

  const paymentLine =
    order.paymentMethod === 'dinheiro' && order.changeFor
      ? `${PAYMENT_LABELS[order.paymentMethod]} (Troco para ${formatCurrency(order.changeFor)})`
      : PAYMENT_LABELS[order.paymentMethod];

  const lines = [
    `💧 *NOVO PEDIDO ${order.code} — ${settings.name}*`,
    '',
    '*Itens:*',
    itemLines,
    '',
    `*Total:* ${formatCurrency(order.total)}${order.deliveryFee === 0 ? ' (Entrega grátis)' : ''}`,
    `*Pagamento:* ${paymentLine}`,
    ...(order.scheduledFor ? [`*Agendado para:* ${order.scheduledFor}`] : []),
    '',
    '*Entrega:*',
    `Cliente: ${order.customer.name}`,
    `Endereço: ${order.customer.street}, nº ${order.customer.number} — ${order.customer.neighborhood}`,
    ...(order.customer.reference ? [`Referência: ${order.customer.reference}`] : []),
    ...(order.notes ? [`Obs.: ${order.notes}`] : []),
  ];

  return `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildAdminStatusWhatsAppUrl(order: Order, settings: StoreSettings): string {
  const rawPhone = order.customer.phone.replace(/\D/g, '');
  const fullPhone = rawPhone.startsWith('55') ? rawPhone : `55${rawPhone}`;

  const statusMessages: Record<Order['status'], string> = {
    novo: `Olá, ${order.customer.name}! Recebemos seu pedido ${order.code} no *${settings.name}*. Já vamos separar sua água!`,
    preparando: `Olá, ${order.customer.name}! Seu pedido ${order.code} já está sendo separado aqui no *${settings.businessName}*.`,
    em_entrega: `🛵 Olá, ${order.customer.name}! Seu pedido ${order.code} *saiu para entrega*! Nosso entregador já está a caminho de ${order.customer.street}, nº ${order.customer.number}.`,
    entregue: `✅ Olá, ${order.customer.name}! Seu pedido ${order.code} foi *entregue*. Obrigado por escolher o *${settings.name}*!`,
    cancelado: `Olá, ${order.customer.name}. Seu pedido ${order.code} no *${settings.name}* foi cancelado. Qualquer dúvida, estamos por aqui!`,
  };

  return `https://wa.me/${fullPhone}?text=${encodeURIComponent(statusMessages[order.status])}`;
}
