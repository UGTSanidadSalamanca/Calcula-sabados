import {
  MONTHLY_MAX_SATURDAYS,
  MONTH_SHORT,
  YearKey,
} from '../data/decretoData';

interface MonthlyGridProps {
  year: YearKey;
  values: number[];
  onChangeMonth: (year: YearKey, monthIndex: number, value: number) => void;
}

export default function MonthlyGrid({ year, values, onChangeMonth }: MonthlyGridProps) {
  const maxPerMonth = MONTHLY_MAX_SATURDAYS[year];

  return (
    <div className="mt-4 pt-4 border-t border-dashed border-[#E4E1DB]">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
        {MONTH_SHORT.map((month, idx) => {
          const max = maxPerMonth[idx];
          const val = values[idx] ?? 0;
          return (
            <div key={month} className="flex flex-col gap-1">
              <div className="flex items-baseline justify-between text-[11px] text-[#5C5954]">
                <label htmlFor={`m-${year}-${idx}`} className="font-medium text-[#171614]">
                  {month}
                </label>
                <span className="tabular-nums">máx {max}</span>
              </div>
              <input
                id={`m-${year}-${idx}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={max}
                value={val}
                onChange={(e) => {
                  const raw = parseInt(e.target.value, 10);
                  const next = Number.isNaN(raw) ? 0 : Math.max(0, Math.min(max, raw));
                  onChangeMonth(year, idx, next);
                }}
                className="w-full px-2.5 py-1.5 text-center font-mono tabular-nums text-sm font-medium rounded-lg border border-[#E4E1DB] bg-[#FAF9F7] text-[#171614] focus:outline-none focus:bg-white focus:border-[#B8121B]"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
