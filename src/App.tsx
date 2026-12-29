import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  GRUPOS,
  GrupoId,
  MAX_SATURDAYS_BY_YEAR,
  MONTHLY_MAX_SATURDAYS,
  OFFICIAL_CONTACT,
  RATES_PER_SATURDAY,
  SavedCalculation,
  SituacionId,
  TURNOS,
  TurnoId,
  YEARS,
  YearKey,
  computeCalculation,
  formatEuro,
} from './data/decretoData';
import SummarySheet from './components/SummarySheet';
import MonthlyGrid from './components/MonthlyGrid';
import RatesTables from './components/RatesTables';
import DocumentAndFaq from './components/DocumentAndFaq';

const STORAGE_KEY = 'ugt_salamanca_sabados_guardados_v1';
const IRPF_PRESETS = [0, 12, 15, 18, 20, 24];

function makeInitialMonthly(): Record<YearKey, number[]> {
  return {
    2024: MONTHLY_MAX_SATURDAYS[2024].map(() => 2),
    2025: MONTHLY_MAX_SATURDAYS[2025].map(() => 2),
    2026: MONTHLY_MAX_SATURDAYS[2026].map(() => 2),
  };
}

function sumArray(arr: number[]): number {
  return arr.reduce((acc, n) => acc + n, 0);
}

function distributeToMonths(year: YearKey, total: number): number[] {
  const caps = MONTHLY_MAX_SATURDAYS[year];
  const out = caps.map(() => 0);
  let remaining = Math.max(0, Math.min(MAX_SATURDAYS_BY_YEAR[year], Math.floor(total)));
  let round = 0;
  while (remaining > 0 && round < 6) {
    for (let i = 0; i < 12 && remaining > 0; i++) {
      if (out[i] < caps[i]) {
        out[i]++;
        remaining--;
      }
    }
    round++;
  }
  return out;
}

export default function App() {
  const [situacion, setSituacion] = useState<SituacionId>('no_cobraba');
  const [grupo, setGrupo] = useState<GrupoId>('A2');
  const [turno, setTurno] = useState<TurnoId>('rotatorio');
  const [entryMode, setEntryMode] = useState<'anual' | 'mensual'>('anual');

  const [counts, setCounts] = useState<Record<YearKey, number>>({
    2024: 24,
    2025: 24,
    2026: 24,
  });
  const [monthly, setMonthly] = useState<Record<YearKey, number[]>>(makeInitialMonthly);

  const [alreadyPaidInput, setAlreadyPaidInput] = useState('');
  const [irpfEnabled, setIrpfEnabled] = useState(false);
  const [irpfPercent, setIrpfPercent] = useState(18);

  const [savedList, setSavedList] = useState<SavedCalculation[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedList]);

  const parsedAlreadyPaid = useMemo(() => {
    const normalized = alreadyPaidInput.replace(',', '.').trim();
    if (!normalized) return 0;
    const val = parseFloat(normalized);
    return Number.isFinite(val) && val > 0 ? val : 0;
  }, [alreadyPaidInput]);

  const result = useMemo(
    () =>
      computeCalculation({
        situacion,
        grupo,
        turno,
        counts,
        alreadyPaid: parsedAlreadyPaid,
        irpfEnabled,
        irpfPercent,
      }),
    [situacion, grupo, turno, counts, parsedAlreadyPaid, irpfEnabled, irpfPercent],
  );

  const setYearTotal = (year: YearKey, nextRaw: number) => {
    const max = MAX_SATURDAYS_BY_YEAR[year];
    const clamped = Math.max(0, Math.min(max, Math.floor(Number.isFinite(nextRaw) ? nextRaw : 0)));
    setCounts((prev) => ({ ...prev, [year]: clamped }));
    setMonthly((prev) => ({ ...prev, [year]: distributeToMonths(year, clamped) }));
  };

  const handleChangeMonth = (year: YearKey, monthIndex: number, value: number) => {
    setMonthly((prev) => {
      const updated = [...prev[year]];
      updated[monthIndex] = value;
      const newSum = sumArray(updated);
      setCounts((c) => ({ ...c, [year]: newSum }));
      return { ...prev, [year]: updated };
    });
  };

  const handleSelectFromTable = (nextTurno: TurnoId, nextGrupo: GrupoId) => {
    setTurno(nextTurno);
    setGrupo(nextGrupo);
    const el = document.getElementById('calculadora');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSave = (label: string) => {
    const item: SavedCalculation = {
      id: `${Date.now()}`,
      label,
      createdAt: new Date().toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }),
      situacion,
      grupo,
      turno,
      counts: { ...counts },
      alreadyPaid: parsedAlreadyPaid,
      irpfEnabled,
      irpfPercent,
      totalGross: result.totalGross,
      pendingGross: result.pendingGross,
    };
    setSavedList((prev) => [item, ...prev].slice(0, 12));
  };

  const handleLoadSaved = (item: SavedCalculation) => {
    setSituacion(item.situacion);
    setGrupo(item.grupo);
    setTurno(item.turno);
    setCounts({ ...item.counts });
    setMonthly({
      2024: distributeToMonths(2024, item.counts[2024]),
      2025: distributeToMonths(2025, item.counts[2025]),
      2026: distributeToMonths(2026, item.counts[2026]),
    });
    setAlreadyPaidInput(item.alreadyPaid > 0 ? String(item.alreadyPaid).replace('.', ',') : '');
    setIrpfEnabled(item.irpfEnabled);
    setIrpfPercent(item.irpfPercent);
    const el = document.getElementById('calculadora');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleDeleteSaved = (id: string) => {
    setSavedList((prev) => prev.filter((x) => x.id !== id));
  };

  const handleDownloadCsv = () => {
    const grupoObj = GRUPOS.find((g) => g.id === grupo)!;
    const turnoObj = TURNOS.find((t) => t.id === turno)!;
    const rows: string[][] = [
      ['Organización', 'UGT Sanidad Salamanca'],
      ['Normativa', 'Decreto 30/2026 (BOCyL 29/12/2026)'],
      [
        'Situación',
        situacion === 'no_cobraba'
          ? 'No los cobraba (retroactividad desde 01/01/2024)'
          : 'Ya los cobraba (efectos desde 01/01/2026)',
      ],
      ['Grupo / Subgrupo', grupoObj.label],
      ['Modalidad de turno', turnoObj.label],
      [],
      ['Año', 'Sábados trabajados', 'Importe por sábado (€)', 'Subtotal bruto (€)'],
    ];

    for (const y of YEARS) {
      const r = result.byYear[y];
      if (!r.active) continue;
      rows.push([
        String(y),
        String(r.count),
        r.rate.toFixed(2).replace('.', ','),
        r.gross.toFixed(2).replace('.', ','),
      ]);
    }

    rows.push([]);
    rows.push(['Total bruto (€)', String(result.totalSaturdays), '', result.totalGross.toFixed(2).replace('.', ',')]);
    if (result.alreadyPaid > 0) {
      rows.push(['Ya abonado (€)', '', '', `-${result.alreadyPaid.toFixed(2).replace('.', ',')}`]);
      rows.push(['Bruto pendiente (€)', '', '', result.pendingGross.toFixed(2).replace('.', ',')]);
    }
    if (result.irpfEnabled) {
      rows.push([`IRPF orientativo (${result.irpfPercent}%)`, '', '', `-${result.irpfAmount.toFixed(2).replace('.', ',')}`]);
      rows.push(['Neto estimado (€)', '', '', result.estimatedNet.toFixed(2).replace('.', ',')]);
    }

    const csv = '\uFEFF' + rows.map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `estimacion_sabados_sacyl_${grupo.toLowerCase()}_${turno}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetAll = () => {
    setCounts({ 2024: 0, 2025: 0, 2026: 0 });
    setMonthly({
      2024: MONTHLY_MAX_SATURDAYS[2024].map(() => 0),
      2025: MONTHLY_MAX_SATURDAYS[2025].map(() => 0),
      2026: MONTHLY_MAX_SATURDAYS[2026].map(() => 0),
    });
    setAlreadyPaidInput('');
  };

  const activeYears = YEARS.filter((y) => (situacion === 'no_cobraba' ? true : y === 2026));

  return (
    <div id="inicio" className="min-h-screen flex flex-col bg-[#F7F6F3] text-[#171614]">
      {/* Top Bar Contract: exactly 3 zones, gap-8, single-line controls */}
      <header className="no-print border-b border-[#E4E1DB] bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#inicio"
            className="text-[17px] font-bold tracking-tight text-[#B8121B] whitespace-nowrap shrink-0"
          >
            UGT Sanidad Salamanca
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C5954]"
          >
            <a
              href="#calculadora"
              className="hover:text-[#171614] transition-colors whitespace-nowrap shrink-0"
            >
              Calculadora
            </a>
            <a
              href="#tablas"
              className="hover:text-[#171614] transition-colors whitespace-nowrap shrink-0"
            >
              Tablas
            </a>
            <a
              href="#documento"
              className="hover:text-[#171614] transition-colors whitespace-nowrap shrink-0"
            >
              Documento
            </a>
            <a
              href="#consultas"
              className="hover:text-[#171614] transition-colors whitespace-nowrap shrink-0"
            >
              Consultas
            </a>
          </nav>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#171614] hover:bg-[#2C2A27] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B]"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir</span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-5 sm:px-6 lg:px-8">
        {/* Compact Hero Header so the calculator appears immediately above the fold */}
        <section className="no-print pt-8 pb-7 lg:pt-10 lg:pb-8">
          <p className="text-xs font-medium text-[#5C5954]">
            <span>Decreto 30/2026</span>
            <span className="mx-2 text-[#B9B4AC]" aria-hidden="true">·</span>
            <span>BOCyL 29 de diciembre de 2026</span>
            <span className="mx-2 text-[#B9B4AC]" aria-hidden="true">·</span>
            <span>Atención Especializada SACYL</span>
          </p>
          <h1 className="mt-2.5 text-[clamp(1.9rem,3.6vw,2.75rem)] font-bold tracking-tight leading-[1.1] text-[#171614] max-w-3xl [text-wrap:balance]">
            Calculadora de retribuciones por sábados trabajados
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#5C5954] max-w-2xl">
            Estima el importe bruto total y los atrasos retroactivos del Complemento de Atención
            Continuada (Modalidad C Sábados) según tu categoría profesional y tu turno.
          </p>
        </section>

        {/* Main 2-column Calculator Workspace */}
        <section id="calculadora" className="pb-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left column: Inputs */}
            <div className="no-print lg:col-span-7 bg-white border border-[#E4E1DB] rounded-xl p-6 lg:p-8 divide-y divide-[#E4E1DB]">
              {/* Step 1: Situation */}
              <div className="pb-7">
                <h2 className="text-base font-semibold text-[#171614]">
                  01. Situación respecto al cobro de sábados
                </h2>
                <p className="mt-1 text-[13px] text-[#5C5954]">
                  Determina si tienes derecho a la retroactividad desde enero de 2024 (Disposición Adicional).
                </p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Situación respecto al cobro de sábados">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={situacion === 'no_cobraba'}
                    onClick={() => setSituacion('no_cobraba')}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B] ${
                      situacion === 'no_cobraba'
                        ? 'border-[#B8121B] bg-[#FDF2F2]'
                        : 'border-[#E4E1DB] bg-white hover:border-[#CBC6BD]'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        situacion === 'no_cobraba' ? 'text-[#B8121B]' : 'text-[#171614]'
                      }`}
                    >
                      No los cobraba antes
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C5954]">
                      Incluye retroactividad de 2024, 2025 y actualización de 2026.
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={situacion === 'ya_cobraba'}
                    onClick={() => setSituacion('ya_cobraba')}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B] ${
                      situacion === 'ya_cobraba'
                        ? 'border-[#B8121B] bg-[#FDF2F2]'
                        : 'border-[#E4E1DB] bg-white hover:border-[#CBC6BD]'
                    }`}
                  >
                    <p
                      className={`text-sm font-semibold ${
                        situacion === 'ya_cobraba' ? 'text-[#B8121B]' : 'text-[#171614]'
                      }`}
                    >
                      Ya los cobraba
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C5954]">
                      Efectos económicos desde el 1 de enero de 2026 (Artículo 2).
                    </p>
                  </button>
                </div>
              </div>

              {/* Step 2: Group / Subgroup */}
              <div className="py-7">
                <h2 className="text-base font-semibold text-[#171614]">
                  02. Grupo o subgrupo profesional
                </h2>
                <p className="mt-1 text-[13px] text-[#5C5954]">
                  Elige tu clasificación en SACYL para aplicar el importe exacto por sábado.
                </p>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Grupo profesional">
                  {GRUPOS.map((g) => {
                    const selected = grupo === g.id;
                    const rate2026 = RATES_PER_SATURDAY[turno][g.id][2026];
                    return (
                      <button
                        key={g.id}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setGrupo(g.id)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B] ${
                          selected
                            ? 'border-[#B8121B] bg-[#FDF2F2]'
                            : 'border-[#E4E1DB] bg-white hover:border-[#CBC6BD]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              selected ? 'text-[#B8121B]' : 'text-[#171614]'
                            }`}
                          >
                            {g.label}
                          </span>
                          <span className="font-mono tabular-nums text-xs font-medium text-[#171614] whitespace-nowrap">
                            {formatEuro(rate2026)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#5C5954]">{g.ejemplos}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 3: Shift */}
              <div className="py-7">
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#171614]">
                      03. Modalidad de turno
                    </h2>
                    <p className="mt-1 text-[13px] text-[#5C5954]">
                      Prestación de servicios en jornada ordinaria de mañana o tarde en sábados.
                    </p>
                  </div>
                </div>

                <div
                  className="mt-4 inline-flex w-full sm:w-auto p-1 rounded-lg bg-[#F1EEE9]"
                  role="tablist"
                  aria-label="Modalidad de turno"
                >
                  {TURNOS.map((t) => {
                    const active = turno === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setTurno(t.id)}
                        className={`flex-1 sm:flex-none px-5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-[#171614] shadow-xs'
                            : 'text-[#5C5954] hover:text-[#171614]'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 4: Number of Saturdays per year */}
              <div className="py-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#171614]">
                      04. Sábados trabajados
                    </h2>
                    <p className="mt-1 text-[13px] text-[#5C5954]">
                      Indica el total por año o desglosa mes a mes según tu planilla.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex p-1 rounded-lg bg-[#F1EEE9]">
                      <button
                        type="button"
                        onClick={() => setEntryMode('anual')}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          entryMode === 'anual'
                            ? 'bg-white text-[#171614] shadow-xs'
                            : 'text-[#5C5954] hover:text-[#171614]'
                        }`}
                      >
                        Por año
                      </button>
                      <button
                        type="button"
                        onClick={() => setEntryMode('mensual')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          entryMode === 'mensual'
                            ? 'bg-white text-[#171614] shadow-xs'
                            : 'text-[#5C5954] hover:text-[#171614]'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Por mes</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-5 divide-y divide-[#EFECE7] border-t border-b border-[#EFECE7]">
                  {activeYears.map((year) => {
                    const row = result.byYear[year];
                    const max = MAX_SATURDAYS_BY_YEAR[year];
                    return (
                      <div key={year} className="py-5">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <div className="flex items-baseline gap-2.5">
                              <span className="text-base font-semibold text-[#171614] tabular-nums">
                                {year}
                              </span>
                              <span className="font-mono tabular-nums text-xs text-[#5C5954]">
                                {formatEuro(row.rate)} / sábado
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] text-[#5C5954]">
                              <button
                                type="button"
                                onClick={() => setYearTotal(year, 12)}
                                className="hover:text-[#B8121B] underline-offset-2 hover:underline cursor-pointer"
                              >
                                12 sáb.
                              </button>
                              <button
                                type="button"
                                onClick={() => setYearTotal(year, 26)}
                                className="hover:text-[#B8121B] underline-offset-2 hover:underline cursor-pointer"
                              >
                                26 sáb.
                              </button>
                              <button
                                type="button"
                                onClick={() => setYearTotal(year, max)}
                                className="hover:text-[#B8121B] underline-offset-2 hover:underline cursor-pointer"
                              >
                                Máx. ({max})
                              </button>
                              <button
                                type="button"
                                onClick={() => setYearTotal(year, 0)}
                                className="hover:text-[#B8121B] underline-offset-2 hover:underline cursor-pointer"
                              >
                                0
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="inline-flex items-center border border-[#E4E1DB] rounded-lg overflow-hidden bg-white">
                              <button
                                type="button"
                                aria-label={`Restar un sábado en ${year}`}
                                onClick={() => setYearTotal(year, row.count - 1)}
                                className="h-10 w-10 inline-flex items-center justify-center text-[#5C5954] hover:bg-[#F7F6F3] hover:text-[#171614] transition-colors cursor-pointer"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={max}
                                aria-label={`Número de sábados trabajados en ${year}`}
                                value={row.count}
                                onChange={(e) => {
                                  const raw = parseInt(e.target.value, 10);
                                  setYearTotal(year, Number.isNaN(raw) ? 0 : raw);
                                }}
                                className="w-14 h-10 text-center font-mono tabular-nums text-sm font-semibold text-[#171614] border-x border-[#E4E1DB] focus:outline-none focus:bg-[#FDF2F2]"
                              />
                              <button
                                type="button"
                                aria-label={`Sumar un sábado en ${year}`}
                                onClick={() => setYearTotal(year, row.count + 1)}
                                className="h-10 w-10 inline-flex items-center justify-center text-[#5C5954] hover:bg-[#F7F6F3] hover:text-[#171614] transition-colors cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="w-24 text-right font-mono tabular-nums text-sm font-semibold text-[#171614] whitespace-nowrap">
                              {formatEuro(row.gross)}
                            </div>
                          </div>
                        </div>

                        {entryMode === 'anual' ? (
                          <div className="mt-4 flex items-center gap-3">
                            <input
                              type="range"
                              min={0}
                              max={max}
                              value={row.count}
                              aria-label={`Deslizador de sábados en ${year}`}
                              onChange={(e) => setYearTotal(year, parseInt(e.target.value, 10))}
                              className="ugt-range w-full"
                            />
                            <span className="text-[11px] font-mono tabular-nums text-[#5C5954] w-10 text-right shrink-0">
                              /{max}
                            </span>
                          </div>
                        ) : (
                          <MonthlyGrid
                            year={year}
                            values={monthly[year]}
                            onChangeMonth={handleChangeMonth}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C5954] hover:text-[#B8121B] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Poner contadores a cero</span>
                  </button>
                </div>
              </div>

              {/* Step 5: Optional payroll adjustments */}
              <div className="pt-7 space-y-5">
                <h2 className="text-base font-semibold text-[#171614]">
                  05. Ajustes opcionales de nómina
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                  <div>
                    <label
                      htmlFor="already-paid"
                      className="block text-[13px] font-medium text-[#171614]"
                    >
                      Cantidades ya abonadas (€)
                    </label>
                    <p className="mt-0.5 text-xs text-[#5C5954]">
                      Si ya cobraste algún importe por sábados, se restará del bruto total.
                    </p>
                    <div className="mt-2 relative">
                      <input
                        id="already-paid"
                        type="text"
                        inputMode="decimal"
                        value={alreadyPaidInput}
                        onChange={(e) => setAlreadyPaidInput(e.target.value)}
                        placeholder="0,00"
                        className="w-full px-3.5 py-2.5 pr-9 rounded-lg border border-[#E4E1DB] bg-[#FAF9F7] font-mono tabular-nums text-sm text-[#171614] focus:outline-none focus:bg-white focus:border-[#B8121B]"
                      />
                      <span
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[#5C5954]"
                        aria-hidden="true"
                      >
                        €
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="irpf-toggle"
                        className="text-[13px] font-medium text-[#171614] cursor-pointer"
                      >
                        Estimar retención IRPF
                      </label>
                      <button
                        id="irpf-toggle"
                        type="button"
                        role="switch"
                        aria-checked={irpfEnabled}
                        onClick={() => setIrpfEnabled((v) => !v)}
                        className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                          irpfEnabled ? 'bg-[#B8121B]' : 'bg-[#D8D3CA]'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                            irpfEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-[#5C5954]">
                      Muestra una aproximación orientativa del importe neto en nómina.
                    </p>

                    {irpfEnabled && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {IRPF_PRESETS.map((pct) => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setIrpfPercent(pct)}
                            className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums font-medium border transition-colors cursor-pointer ${
                              irpfPercent === pct
                                ? 'border-[#B8121B] bg-[#FDF2F2] text-[#B8121B]'
                                : 'border-[#E4E1DB] bg-white text-[#5C5954] hover:text-[#171614]'
                            }`}
                          >
                            {pct}%
                          </button>
                        ))}
                        <input
                          type="number"
                          min={0}
                          max={47}
                          step={0.5}
                          aria-label="Porcentaje IRPF manual"
                          value={irpfPercent}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setIrpfPercent(Number.isNaN(val) ? 0 : Math.max(0, Math.min(47, val)));
                          }}
                          className="w-16 px-2 py-1 rounded-md border border-[#E4E1DB] bg-[#FAF9F7] font-mono tabular-nums text-xs text-center text-[#171614] focus:outline-none focus:border-[#B8121B]"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Summary Sheet */}
            <div className="lg:col-span-5">
              <SummarySheet
                situacion={situacion}
                grupo={grupo}
                turno={turno}
                result={result}
                onSave={handleSave}
                onDownloadCsv={handleDownloadCsv}
                onPrint={handlePrint}
              />
            </div>
          </div>

          {/* Saved calculations (shown only when user has saved entries) */}
          {savedList.length > 0 && (
            <div className="no-print mt-10 bg-white border border-[#E4E1DB] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E4E1DB] flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#171614]">
                  Cálculos guardados en este dispositivo ({savedList.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSavedList([])}
                  className="text-xs font-medium text-[#5C5954] hover:text-[#B8121B] transition-colors cursor-pointer"
                >
                  Vaciar lista
                </button>
              </div>
              <div className="divide-y divide-[#EFECE7]">
                {savedList.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#FAF9F7] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleLoadSaved(item)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[#171614] truncate">{item.label}</p>
                      <p className="text-xs text-[#5C5954] mt-0.5 tabular-nums">
                        {item.createdAt} · {item.situacion === 'no_cobraba' ? 'Con retroactividad 2024' : 'Desde 2026'}
                      </p>
                    </button>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#171614]">
                        {formatEuro(item.alreadyPaid > 0 ? item.pendingGross : item.totalGross)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSaved(item.id)}
                        aria-label={`Eliminar ${item.label}`}
                        className="p-1.5 rounded-md text-[#5C5954] hover:text-[#B8121B] hover:bg-[#FDF2F2] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="no-print">
          <RatesTables
            selectedGrupo={grupo}
            selectedTurno={turno}
            onSelectRate={handleSelectFromTable}
          />
          <DocumentAndFaq />
        </div>
      </main>

      {/* Institutional Footer */}
      <footer className="no-print border-t border-[#E4E1DB] bg-white">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-xs text-[#5C5954]">
          <div className="space-y-1">
            <p className="font-semibold text-[#171614]">
              {OFFICIAL_CONTACT.delegacion} · {OFFICIAL_CONTACT.secretaria}
            </p>
            <p>
              {OFFICIAL_CONTACT.direccion} · Tel. {OFFICIAL_CONTACT.telefono} ·{' '}
              <a
                href={`mailto:${OFFICIAL_CONTACT.email}`}
                className="hover:text-[#B8121B] underline-offset-2 hover:underline"
              >
                {OFFICIAL_CONTACT.email}
              </a>
            </p>
          </div>
          <div className="flex items-center gap-5 shrink-0">
            <span className="tabular-nums">{OFFICIAL_CONTACT.web}</span>
            <a
              href="#inicio"
              className="font-medium text-[#171614] hover:text-[#B8121B] transition-colors whitespace-nowrap"
            >
              Volver arriba
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
