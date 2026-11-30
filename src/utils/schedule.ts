import { DaySchedule, StoreSettings } from '../types';

export const DELIVERY_SCHEDULE: DaySchedule[] = [
  {
    label: 'Segunda a Sexta',
    days: [1, 2, 3, 4, 5],
    shifts: [
      { start: '07:30', end: '11:50' },
      { start: '15:00', end: '18:45' },
    ],
  },
  {
    label: 'Sábado',
    days: [6],
    shifts: [
      { start: '07:30', end: '11:50' },
      { start: '15:00', end: '18:00' },
    ],
  },
  {
    label: 'Domingo',
    days: [0],
    shifts: [{ start: '08:00', end: '11:45' }],
  },
];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export interface StoreOpenState {
  isOpen: boolean;
  headline: string;
  detail: string;
  nextShiftLabel?: string;
}

export function getStoreOpenState(
  settings: StoreSettings,
  now: Date = new Date()
): StoreOpenState {
  if (settings.statusMode === 'open') {
    return {
      isOpen: true,
      headline: 'Aberto para entregas',
      detail: `Entrega estimada em ${settings.estimatedMinutes}`,
    };
  }

  if (settings.statusMode === 'closed') {
    return {
      isOpen: false,
      headline: 'Entregas pausadas',
      detail: 'Você pode agendar seu pedido para o próximo turno',
      nextShiftLabel: 'Próximo turno disponível',
    };
  }

  const day = now.getDay();
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const todayRule = DELIVERY_SCHEDULE.find((rule) => rule.days.includes(day));

  if (todayRule) {
    for (const shift of todayRule.shifts) {
      const start = toMinutes(shift.start);
      const end = toMinutes(shift.end);
      if (currentMins >= start && currentMins <= end) {
        return {
          isOpen: true,
          headline: 'Aberto agora',
          detail: `Entregas até ${shift.end.replace(':', 'h')} · ${settings.estimatedMinutes}`,
        };
      }
    }

    const upcomingToday = todayRule.shifts.find((s) => toMinutes(s.start) > currentMins);
    if (upcomingToday) {
      return {
        isOpen: false,
        headline: 'Fechado no momento',
        detail: `Voltamos hoje às ${upcomingToday.start.replace(':', 'h')}`,
        nextShiftLabel: `Hoje às ${upcomingToday.start.replace(':', 'h')}`,
      };
    }
  }

  const tomorrowDay = (day + 1) % 7;
  const tomorrowRule = DELIVERY_SCHEDULE.find((rule) => rule.days.includes(tomorrowDay));
  const tomorrowStart = tomorrowRule?.shifts[0]?.start ?? '07:30';

  return {
    isOpen: false,
    headline: 'Fechado no momento',
    detail: `Próxima entrega amanhã às ${tomorrowStart.replace(':', 'h')}`,
    nextShiftLabel: `Amanhã às ${tomorrowStart.replace(':', 'h')}`,
  };
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return 'agora mesmo';
  if (diffMin === 1) return 'há 1 min';
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return 'há 1h';
  if (diffHours < 24) return `há ${diffHours}h`;
  return new Date(isoDate).toLocaleDateString('pt-BR');
}
