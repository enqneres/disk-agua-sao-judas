export type OrderStatus =
  | 'novo'
  | 'preparando'
  | 'em_entrega'
  | 'entregue'
  | 'cancelado';

export type PaymentMethod = 'pix' | 'dinheiro' | 'cartao_debito' | 'cartao_credito';

export interface Product {
  id: string;
  name: string;
  volume: string;
  price: number;
  vasilhamePrice: number;
  description: string;
  badge?: string;
  image: string;
  accentColor: string;
  active: boolean;
}

export interface CartItem {
  productId: string;
  productName: string;
  unitPrice: number;
  vasilhamePrice: number;
  includeVasilhame: boolean;
  quantity: number;
  image: string;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  street: string;
  number: string;
  neighborhood: string;
  reference: string;
}

export interface Order {
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  customer: CustomerProfile;
  paymentMethod: PaymentMethod;
  changeFor?: number | null;
  notes?: string;
  scheduledFor?: string;
}

export interface StoreSettings {
  name: string;
  businessName: string;
  tagline: string;
  whatsapp: string;
  whatsappDisplay: string;
  instagram: string;
  pixKey: string;
  pixRecipient: string;
  deliveryFee: number;
  estimatedMinutes: string;
  statusMode: 'auto' | 'open' | 'closed';
}

export interface ScheduleShift {
  start: string; // HH:mm
  end: string;   // HH:mm
}

export interface DaySchedule {
  label: string;
  days: number[]; // 0 = Sun, 1..5 = Mon..Fri, 6 = Sat
  shifts: ScheduleShift[];
}
