import { useState } from 'react';
import { Bookmark, Check, Copy, Download, Printer } from 'lucide-react';
import {
  CalculationResult,
  GRUPOS,
  GrupoId,
  SituacionId,
  TURNOS,
  TurnoId,
  YEARS,
  formatEuro,
} from '../data/decretoData';

interface SummarySheetProps {
  situacion: SituacionId;
  grupo: GrupoId;
  turno: TurnoId;
  result: CalculationResult;
  onSave: (label: string) => void;
  onDownloadCsv: () => void;
  onPrint: () => void;
}

const YEAR_BAR_COLORS: Record<number, string> = {
  2024: 'bg-[#8F8A82]',
  2025: 'bg-[#3F3C38]',
  2026: 'bg-[#B8121B]',
};

export default function SummarySheet({
  situacion,
  grupo,
  turno,
  result,
  onSave,
  onDownloadCsv,
  onPrint,
}: SummarySheetProps) {
  const [copied, setCopied] = useState(false);
  const [savingOpen, setSavingOpen] = useState(false);
  const [saveLabel, setSaveLabel] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const grupoObj = GRUPOS.find((g) => g.id === grupo)!;
  const turnoObj = TURNOS.find((t) => t.id === turno)!;

  const activeYears = YEARS.filter((y) => result.byYear[y].active);
  const hasAnyDeduction = result.alreadyPaid > 0;
  const headlineAmount = hasAnyDeduction ? result.pendingGross : result.totalGross;

  const buildShareText = () => {
    const lines = [
      'UGT Sanidad Salamanca — Estimación Sábados SACYL (Decreto 30/2026)',
      `Situación: ${situacion === 'no_cobraba' ? 'No los cobraba (retroactividad desde 01/01/2024)' : 'Ya los cobraba (efectos desde 01/01/2026)'}`,
      `Grupo: ${grupoObj.label} · ${turnoObj.label}`,
      '',
    ];
    for (const y of activeYears) {
      const row = result.byYear[y];
      lines.push(
        `${y}: ${row.count} sáb. × ${formatEuro(row.rate)} = ${formatEuro(row.gross)}`,
      );
    }
    lines.push('');
    lines.push(`Total bruto: ${formatEuro(result.totalGross)} (${result.totalSaturdays} sábados)`);
    if (hasAnyDeduction) {
      lines.push(`Descuento ya cobrado: −${formatEuro(result.alreadyPaid)}`);
      lines.push(`Bruto pendiente estimado: ${formatEuro(result.pendingGross)}`);
    }
    if (result.irpfEnabled) {
      lines.push(`IRPF orientativo (${result.irpfPercent}%): −${formatEuro(result.irpfAmount)}`);
      lines.push(`Neto estimado en nómina: ${formatEuro(result.estimatedNet)}`);
    }
    lines.push('');
    lines.push('Cálculo orientativo basado en el Decreto 30/2026 (BOCyL 29/12/2026).');
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildShareText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = buildShareText();
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleConfirmSave = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultName = `${grupoObj.shortLabel} · ${turnoObj.label} (${result.totalSaturdays} sáb.)`;
    onSave(saveLabel.trim() || defaultName);
    setSaveLabel('');
    setSavingOpen(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <aside
      aria-label="Resumen de la liquidación estimada"
      className="print-sheet bg-white border border-[#E4E1DB] rounded-xl p-6 lg:p-7 lg:sticky lg:top-6"
    >
      {/* Print-only official heading */}
      <div className="hidden print-only mb-5 pb-4 border-b border-[#D1CCC4]">
        <p className="text-xs font-semibold text-[#B8121B]">UGT Sanidad Salamanca</p>
        <h2 className="text-xl font-bold text-[#171614] mt-1">
          Hoja de estimación — Retribuciones sábados SACYL (Decreto 30/2026)
        </h2>
        <p className="text-xs text-[#5C5954] mt-1">
          Fecha de cálculo: {new Date().toLocaleDateString('es-ES')} · {grupoObj.label} · {turnoObj.label}
        </p>
      </div>

      {/* Main total */}
      <div className="pb-5 border-b border-[#E4E1DB]">
        <p className="text-[13px] font-medium text-[#5C5954]">
          {hasAnyDeduction ? 'Importe bruto pendiente estimado' : 'Total bruto estimado a percibir'}
        </p>
        <div className="mt-2 flex items-baseline gap-2 flex-wrap">
          <span
            data-testid="total-gross"
            className="font-mono tabular-nums text-[clamp(2rem,3.4vw,2.75rem)] font-semibold leading-none tracking-tight text-[#171614]"
          >
            {formatEuro(headlineAmount)}
          </span>
          <span className="text-xs font-medium text-[#5C5954]">brutos</span>
        </div>
        <p className="mt-2.5 text-xs text-[#5C5954] leading-relaxed">
          {grupoObj.label} · {turnoObj.label} ·{' '}
          <span className="tabular-nums font-medium text-[#171614]">
            {result.totalSaturdays} {result.totalSaturdays === 1 ? 'sábado' : 'sábados'}
          </span>
        </p>
      </div>

      {/* Proportional distribution bar */}
      {result.totalGross > 0 && activeYears.length > 1 && (
        <div className="py-4 border-b border-[#E4E1DB]">
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#EFECE7]">
            {activeYears.map((y) => {
              const share = (result.byYear[y].gross / result.totalGross) * 100;
              if (share <= 0) return null;
              return (
                <div
                  key={y}
                  className={`${YEAR_BAR_COLORS[y]} transition-[width] duration-200`}
                  style={{ width: `${share}%` }}
                  title={`${y}: ${formatEuro(result.byYear[y].gross)}`}
                />
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#5C5954]">
            {activeYears.map((y) => {
              const share =
                result.totalGross > 0
                  ? Math.round((result.byYear[y].gross / result.totalGross) * 100)
                  : 0;
              return (
                <span key={y} className="inline-flex items-center gap-1.5 tabular-nums">
                  <span
                    className={`inline-block h-2 w-2 rounded-[2px] ${YEAR_BAR_COLORS[y]}`}
                    aria-hidden="true"
                  />
                  <span>
                    {y} ({share}%)
                  </span>
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Breakdown ledger */}
      <dl className="py-4 space-y-3 text-sm border-b border-[#E4E1DB]">
        {activeYears.map((y) => {
          const row = result.byYear[y];
          return (
            <div key={y} className="flex items-baseline justify-between gap-4">
              <dt className="text-[#5C5954]">
                <span className="font-medium text-[#171614] tabular-nums">{y}</span>
                <span className="ml-2 text-xs tabular-nums">
                  {row.count} × {formatEuro(row.rate)}
                </span>
              </dt>
              <dd className="font-mono tabular-nums font-medium text-[#171614] whitespace-nowrap">
                {formatEuro(row.gross)}
              </dd>
            </div>
          );
        })}

        {hasAnyDeduction && (
          <>
            <div className="pt-2.5 border-t border-dashed border-[#E4E1DB] flex items-baseline justify-between gap-4">
              <dt className="text-[#5C5954]">Subtotal bruto calculado</dt>
              <dd className="font-mono tabular-nums text-[#171614] whitespace-nowrap">
                {formatEuro(result.totalGross)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[#5C5954]">Cantidades ya abonadas</dt>
              <dd className="font-mono tabular-nums text-[#B8121B] whitespace-nowrap">
                −{formatEuro(result.alreadyPaid)}
              </dd>
            </div>
          </>
        )}
      </dl>

      {/* Optional IRPF estimate */}
      {result.irpfEnabled && (
        <dl className="py-4 space-y-2.5 text-sm border-b border-[#E4E1DB]">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-[#5C5954]">
              Retención IRPF orientativa ({result.irpfPercent}%)
            </dt>
            <dd className="font-mono tabular-nums text-[#5C5954] whitespace-nowrap">
              −{formatEuro(result.irpfAmount)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-1">
            <dt className="font-semibold text-[#171614]">Neto estimado en nómina</dt>
            <dd
              data-testid="total-net"
              className="font-mono tabular-nums text-lg font-semibold text-[#171614] whitespace-nowrap"
            >
              {formatEuro(result.estimatedNet)}
            </dd>
          </div>
        </dl>
      )}

      {/* Actions */}
      <div className="no-print mt-5 space-y-2.5">
        <button
          type="button"
          onClick={handleCopy}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#B8121B] hover:bg-[#940E15] text-white text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B] cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4" />
              <span>Resumen copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copiar resumen</span>
            </>
          )}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E1DB] bg-white hover:bg-[#F7F6F3] text-[#171614] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B]"
          >
            <Printer className="w-3.5 h-3.5 text-[#5C5954]" />
            <span>Imprimir PDF</span>
          </button>
          <button
            type="button"
            onClick={onDownloadCsv}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-[#E4E1DB] bg-white hover:bg-[#F7F6F3] text-[#171614] text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8121B]"
          >
            <Download className="w-3.5 h-3.5 text-[#5C5954]" />
            <span>Exportar CSV</span>
          </button>
        </div>

        {/* Save calculation inline control */}
        {!savingOpen ? (
          <button
            type="button"
            onClick={() => setSavingOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-medium text-[#5C5954] hover:text-[#171614] hover:bg-[#F7F6F3] transition-colors whitespace-nowrap cursor-pointer"
          >
            {savedNotice ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#B8121B]" />
                <span className="text-[#B8121B]">Cálculo guardado en este dispositivo</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5" />
                <span>Guardar cálculo</span>
              </>
            )}
          </button>
        ) : (
          <form onSubmit={handleConfirmSave} className="pt-2 space-y-2">
            <label htmlFor="save-calc-label" className="block text-xs font-medium text-[#5C5954]">
              Nombre para identificarlo
            </label>
            <input
              id="save-calc-label"
              type="text"
              value={saveLabel}
              onChange={(e) => setSaveLabel(e.target.value)}
              placeholder={`${grupoObj.shortLabel} · ${turnoObj.label}`}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E4E1DB] bg-[#FAF9F7] text-[#171614] focus:outline-none focus:border-[#B8121B]"
              autoFocus
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#171614] hover:bg-[#2C2A27] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavingOpen(false);
                  setSaveLabel('');
                }}
                className="px-3 py-1.5 rounded-lg border border-[#E4E1DB] text-xs font-medium text-[#5C5954] hover:text-[#171614] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Disclaimer */}
      <p className="mt-5 pt-4 border-t border-[#E4E1DB] text-[12px] leading-relaxed text-[#5C5954]">
        Cálculo orientativo elaborado por <strong className="font-semibold text-[#171614]">UGT Sanidad Salamanca</strong>{' '}
        a partir de las cuantías del Decreto 30/2026 (BOCyL 29/12/2026). El importe definitivo en nómina
        dependerá de los sábados efectivamente certificados y de las deducciones fiscales y de Seguridad Social aplicables.
      </p>
    </aside>
  );
}
