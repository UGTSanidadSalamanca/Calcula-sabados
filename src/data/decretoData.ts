export type GrupoId = 'A2' | 'C1' | 'C2' | 'OTRAS';
export type TurnoId = 'rotatorio' | 'diurno';
export type SituacionId = 'no_cobraba' | 'ya_cobraba';
export type YearKey = 2024 | 2025 | 2026;

export const YEARS: YearKey[] = [2024, 2025, 2026];

export const PDF_DOCUMENT_URL =
  '/assets/aistudio/Decreto_Retribuciones_Sa_bados_29.12.2026_93ccbc1c.pdf';

export interface GrupoOption {
  id: GrupoId;
  label: string;
  shortLabel: string;
  ejemplos: string;
}

export const GRUPOS: GrupoOption[] = [
  {
    id: 'A2',
    label: 'Subgrupo A2',
    shortLabel: 'A2',
    ejemplos: 'Enfermería, Fisioterapia, Matrona, Terapia Ocupacional',
  },
  {
    id: 'C1',
    label: 'Subgrupo C1',
    shortLabel: 'C1',
    ejemplos: 'Técnicos Superiores Sanitarios, Administrativo',
  },
  {
    id: 'C2',
    label: 'Subgrupo C2',
    shortLabel: 'C2',
    ejemplos: 'TCAE, Auxiliar Administrativo, Técnicos',
  },
  {
    id: 'OTRAS',
    label: 'Otras agrupaciones profesionales',
    shortLabel: 'Otras',
    ejemplos: 'Celador/a, Pinche, Personal de servicios',
  },
];

export const TURNOS: { id: TurnoId; label: string; descripcion: string }[] = [
  {
    id: 'rotatorio',
    label: 'Turno rotatorio',
    descripcion: 'Jornada ordinaria de mañana o tarde en sábados',
  },
  {
    id: 'diurno',
    label: 'Turno diurno',
    descripcion: 'Jornada ordinaria de mañana o tarde en sábados',
  },
];

/**
 * Cuantías oficiales por sábado (€ brutos) según Decreto 30/2026
 * (modifica el Decreto 61/2005) — Complemento de Atención Continuada Modalidad C Sábados.
 * Fuente: UGT Informa Sanidad Castilla y León (29.12.2026).
 */
export const RATES_PER_SATURDAY: Record<TurnoId, Record<GrupoId, Record<YearKey, number>>> = {
  rotatorio: {
    A2: { 2024: 20.28, 2025: 40.56, 2026: 41.17 },
    C1: { 2024: 16.25, 2025: 32.49, 2026: 32.98 },
    C2: { 2024: 14.21, 2025: 28.41, 2026: 28.84 },
    OTRAS: { 2024: 13.91, 2025: 27.82, 2026: 28.24 },
  },
  diurno: {
    A2: { 2024: 18.66, 2025: 37.32, 2026: 37.88 },
    C1: { 2024: 15.21, 2025: 30.42, 2026: 30.88 },
    C2: { 2024: 13.49, 2025: 26.99, 2026: 27.39 },
    OTRAS: { 2024: 13.31, 2025: 26.62, 2026: 27.02 },
  },
};

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const MONTH_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/** Número exacto de sábados del calendario en cada mes y año */
export function getSaturdaysInMonth(year: YearKey, monthIndex: number): number {
  let count = 0;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  for (let day = 1; day <= daysInMonth; day++) {
    if (new Date(year, monthIndex, day).getDay() === 6) {
      count++;
    }
  }
  return count;
}

export function getMaxSaturdaysInYear(year: YearKey): number {
  let total = 0;
  for (let m = 0; m < 12; m++) {
    total += getSaturdaysInMonth(year, m);
  }
  return total;
}

export const MAX_SATURDAYS_BY_YEAR: Record<YearKey, number> = {
  2024: getMaxSaturdaysInYear(2024),
  2025: getMaxSaturdaysInYear(2025),
  2026: getMaxSaturdaysInYear(2026),
};

export const MONTHLY_MAX_SATURDAYS: Record<YearKey, number[]> = {
  2024: MONTH_NAMES.map((_, i) => getSaturdaysInMonth(2024, i)),
  2025: MONTH_NAMES.map((_, i) => getSaturdaysInMonth(2025, i)),
  2026: MONTH_NAMES.map((_, i) => getSaturdaysInMonth(2026, i)),
};

export interface YearCalculation {
  year: YearKey;
  count: number;
  rate: number;
  gross: number;
  active: boolean;
}

export interface CalculationResult {
  byYear: Record<YearKey, YearCalculation>;
  totalSaturdays: number;
  totalGross: number;
  alreadyPaid: number;
  pendingGross: number;
  irpfEnabled: boolean;
  irpfPercent: number;
  irpfAmount: number;
  estimatedNet: number;
}

export function computeCalculation(params: {
  situacion: SituacionId;
  grupo: GrupoId;
  turno: TurnoId;
  counts: Record<YearKey, number>;
  alreadyPaid: number;
  irpfEnabled: boolean;
  irpfPercent: number;
}): CalculationResult {
  const { situacion, grupo, turno, counts, alreadyPaid, irpfEnabled, irpfPercent } = params;

  const byYear = {} as Record<YearKey, YearCalculation>;
  let totalSaturdays = 0;
  let totalGrossCents = 0;

  for (const year of YEARS) {
    const active = situacion === 'no_cobraba' ? true : year === 2026;
    const rate = RATES_PER_SATURDAY[turno][grupo][year];
    const safeCount = active ? Math.max(0, Math.min(MAX_SATURDAYS_BY_YEAR[year], Math.floor(counts[year] || 0))) : 0;
    const grossCents = Math.round(safeCount * Math.round(rate * 100));

    byYear[year] = {
      year,
      count: safeCount,
      rate,
      gross: grossCents / 100,
      active,
    };

    totalSaturdays += safeCount;
    totalGrossCents += grossCents;
  }

  const totalGross = totalGrossCents / 100;
  const safeAlreadyPaid = Math.max(0, Number.isFinite(alreadyPaid) ? alreadyPaid : 0);
  const pendingGross = Math.max(0, Math.round((totalGross - safeAlreadyPaid) * 100) / 100);
  const safeIrpf = irpfEnabled ? Math.max(0, Math.min(47, irpfPercent)) : 0;
  const irpfAmount = Math.round(pendingGross * (safeIrpf / 100) * 100) / 100;
  const estimatedNet = Math.round((pendingGross - irpfAmount) * 100) / 100;

  return {
    byYear,
    totalSaturdays,
    totalGross,
    alreadyPaid: safeAlreadyPaid,
    pendingGross,
    irpfEnabled,
    irpfPercent: safeIrpf,
    irpfAmount,
    estimatedNet,
  };
}

const eurFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatEuro(value: number): string {
  return eurFormatter.format(value);
}

export interface SavedCalculation {
  id: string;
  label: string;
  createdAt: string;
  situacion: SituacionId;
  grupo: GrupoId;
  turno: TurnoId;
  counts: Record<YearKey, number>;
  alreadyPaid: number;
  irpfEnabled: boolean;
  irpfPercent: number;
  totalGross: number;
  pendingGross: number;
}

export const FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: '¿Qué retribuye el Complemento de Atención Continuada Modalidad C Sábados?',
    answer:
      'Según el Artículo 1 del Decreto 30/2026 (que modifica el Decreto 61/2005), este complemento retribuye la prestación de servicios dentro de la jornada ordinaria en horario de mañana o de tarde en sábados por el personal que realiza turno rotatorio o turno diurno en el ámbito de atención especializada de SACYL.',
  },
  {
    question: '¿Quién tiene derecho a la retroactividad desde el 1 de enero de 2024?',
    answer:
      'Conforme a la Disposición Adicional (Igualdad en el reconocimiento), la retroactividad desde el 1 de enero de 2024 se aplica a todas aquellas categorías profesionales que ya venían realizando sábados y no estaban retribuidas. En ese caso se abonan las cuantías correspondientes a 2024, 2025 y 2026.',
  },
  {
    question: '¿Qué ocurre si mi categoría ya cobraba los sábados antes del Decreto 30/2026?',
    answer:
      'Según el Artículo 2 (Efectos económicos), se reconocen las nuevas cuantías actualizadas desde el 1 de enero de 2026 tanto para las categorías que realizan sábados como para las que ya lo venían cobrando. Si ya percibiste alguna cantidad en nómina durante 2026, puedes restarla en «Ajustes opcionales» para estimar la diferencia pendiente.',
  },
  {
    question: '¿Por qué la cuantía de 2024 es aproximadamente la mitad que la de 2025?',
    answer:
      'Así figuran recogidas las tablas oficiales en la Disposición Adicional del Decreto 30/2026 difundidas por UGT Sanidad Castilla y León el 29 de diciembre de 2026. Esta calculadora aplica de forma exacta el importe unitario publicado para cada año, turno y subgrupo sin redondeos intermedios.',
  },
  {
    question: '¿Las cantidades mostradas son brutas o netas?',
    answer:
      'Las cuantías del Decreto 30/2026 son importes brutos por sábado. La cifra principal de la calculadora muestra siempre el total bruto. De forma opcional puedes activar una estimación orientativa de IRPF para aproximar el neto en nómina; el importe final exacto dependerá de tu situación fiscal personal y de las cotizaciones de tu nómina en SACYL.',
  },
];

export const OFFICIAL_CONTACT = {
  delegacion: 'UGT Sanidad Salamanca',
  secretaria: 'Secretaría de Sanidad UGT-Servicios Públicos Castilla y León',
  direccion: 'C/ Gamazo, 13 · 4ª Planta · 47004 Valladolid',
  telefono: '983 305 500',
  email: 'sanidadcyl@ugt-sp.ugt.org',
  web: 'castillayleon.ugt-sp.es',
};
