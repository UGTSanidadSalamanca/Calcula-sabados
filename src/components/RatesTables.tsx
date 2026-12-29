import { GRUPOS, GrupoId, RATES_PER_SATURDAY, TURNOS, TurnoId, formatEuro } from '../data/decretoData';

interface RatesTablesProps {
  selectedGrupo: GrupoId;
  selectedTurno: TurnoId;
  onSelectRate: (turno: TurnoId, grupo: GrupoId) => void;
}

export default function RatesTables({
  selectedGrupo,
  selectedTurno,
  onSelectRate,
}: RatesTablesProps) {
  return (
    <section id="tablas" className="py-12 lg:py-16 border-t border-[#E4E1DB]">
      <div className="max-w-2xl">
        <h2 className="text-2xl lg:text-[28px] font-semibold tracking-tight text-[#171614] [text-wrap:balance]">
          Tablas oficiales del Decreto 30/2026
        </h2>
        <p className="mt-2.5 text-[15px] leading-relaxed text-[#5C5954]">
          Cuantías brutas por sábado trabajado en atención especializada (Complemento de Atención
          Continuada, Modalidad C Sábados). Pulsa cualquier fila para cargarla directamente en la
          calculadora.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {TURNOS.map((turno) => {
          const isCurrentTurno = turno.id === selectedTurno;
          return (
            <div
              key={turno.id}
              className="bg-white border border-[#E4E1DB] rounded-xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#E4E1DB] flex items-baseline justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#171614]">{turno.label}</h3>
                  <p className="text-xs text-[#5C5954] mt-0.5">{turno.descripcion}</p>
                </div>
                {isCurrentTurno && (
                  <span className="text-xs font-medium text-[#B8121B] whitespace-nowrap shrink-0">
                    Seleccionado
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#E4E1DB] bg-[#FAF9F7] text-left text-xs font-medium text-[#5C5954]">
                      <th className="py-3 px-5 font-medium">Grupo / subgrupo</th>
                      <th className="py-3 px-3 text-right font-medium tabular-nums">2024</th>
                      <th className="py-3 px-3 text-right font-medium tabular-nums">2025</th>
                      <th className="py-3 px-5 text-right font-medium tabular-nums text-[#171614]">
                        2026
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE7]">
                    {GRUPOS.map((grupo) => {
                      const rates = RATES_PER_SATURDAY[turno.id][grupo.id];
                      const isSelectedRow = isCurrentTurno && grupo.id === selectedGrupo;
                      return (
                        <tr
                          key={grupo.id}
                          onClick={() => onSelectRate(turno.id, grupo.id)}
                          className={`transition-colors cursor-pointer ${
                            isSelectedRow
                              ? 'bg-[#FDF2F2] text-[#171614]'
                              : 'hover:bg-[#FAF9F7] text-[#171614]'
                          }`}
                        >
                          <td className="py-3.5 px-5 font-medium">
                            <span className={isSelectedRow ? 'text-[#B8121B] font-semibold' : ''}>
                              {grupo.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#5C5954] whitespace-nowrap">
                            {formatEuro(rates[2024])}
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#5C5954] whitespace-nowrap">
                            {formatEuro(rates[2025])}
                          </td>
                          <td
                            className={`py-3.5 px-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                              isSelectedRow ? 'text-[#B8121B]' : 'text-[#171614]'
                            }`}
                          >
                            {formatEuro(rates[2026])}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
