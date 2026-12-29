import { useState } from 'react';
import { ChevronDown, Download, ExternalLink, FileText } from 'lucide-react';
import { FAQ_ITEMS, PDF_DOCUMENT_URL } from '../data/decretoData';

export default function DocumentAndFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [showPreview, setShowPreview] = useState(false);

  return (
    <>
      {/* Official document section */}
      <section id="documento" className="py-12 lg:py-16 border-t border-[#E4E1DB]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <h2 className="text-2xl lg:text-[28px] font-semibold tracking-tight text-[#171614] [text-wrap:balance]">
              Resumen normativo y documento oficial
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#5C5954]">
              Puntos clave recogidos en el boletín informativo de UGT Sanidad Castilla y León
              publicado el 29 de diciembre de 2026 tras la publicación del Decreto 30/2026 en el
              BOCyL.
            </p>

            <dl className="mt-6 divide-y divide-[#E4E1DB] border-t border-b border-[#E4E1DB] text-sm">
              <div className="py-4">
                <dt className="font-semibold text-[#171614]">
                  Artículo 1 · Modalidad C Sábados
                </dt>
                <dd className="mt-1 text-[#5C5954] leading-relaxed">
                  Retribuye los servicios prestados dentro de la jornada ordinaria de mañana o de
                  tarde en sábados por personal en turno rotatorio o diurno de atención
                  especializada.
                </dd>
              </div>
              <div className="py-4">
                <dt className="font-semibold text-[#171614]">
                  Artículo 2 · Efectos económicos
                </dt>
                <dd className="mt-1 text-[#5C5954] leading-relaxed">
                  Reconoce las cuantías de 2026 desde el 1 de enero de 2026 para todas las
                  categorías que realizan sábados y para las que ya los venían cobrando.
                </dd>
              </div>
              <div className="py-4">
                <dt className="font-semibold text-[#171614]">
                  Disposición Adicional · Retroactividad 2024
                </dt>
                <dd className="mt-1 text-[#5C5954] leading-relaxed">
                  Establece la retroactividad desde el 1 de enero de 2024 para todas las categorías
                  profesionales que venían realizando sábados sin estar retribuidos.
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E4E1DB] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E4E1DB] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-5 h-5 text-[#B8121B] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#171614] truncate">
                    UGT Informa — Decreto 30/2026 (Sábados SACYL)
                  </p>
                  <p className="text-xs text-[#5C5954]">PDF oficial · 2 páginas · 29/12/2026</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E1DB] text-xs font-medium text-[#171614] hover:bg-[#F7F6F3] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-[#5C5954]" />
                  <span>{showPreview ? 'Ocultar vista' : 'Ver PDF aquí'}</span>
                </button>
                <a
                  href={PDF_DOCUMENT_URL}
                  download="UGT_Informa_Decreto_30_2026_Sabados_SACYL.pdf"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171614] hover:bg-[#2C2A27] text-white text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar</span>
                </a>
              </div>
            </div>

            {showPreview ? (
              <div className="bg-[#EFECE7] h-[540px] w-full">
                <object
                  data={PDF_DOCUMENT_URL}
                  type="application/pdf"
                  className="w-full h-full"
                  aria-label="Documento PDF UGT Informa Decreto 30/2026"
                >
                  <div className="h-full flex flex-col items-center justify-center p-6 text-center">
                    <FileText className="w-8 h-8 text-[#5C5954] mb-3" />
                    <p className="text-sm text-[#171614] font-medium">
                      Tu navegador no permite previsualizar PDFs incrustados.
                    </p>
                    <a
                      href={PDF_DOCUMENT_URL}
                      download="UGT_Informa_Decreto_30_2026_Sabados_SACYL.pdf"
                      className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B8121B] text-white text-sm font-medium hover:bg-[#940E15] transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Descargar PDF oficial</span>
                    </a>
                  </div>
                </object>
              </div>
            ) : (
              <div className="p-6 lg:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="max-w-md">
                  <p className="font-serif text-lg leading-snug text-[#171614]">
                    “Se hace efectiva la retribución de los sábados tras años de lucha sindical para
                    acabar con la discriminación sufrida por muchas categorías.”
                  </p>
                  <p className="mt-3 text-xs text-[#5C5954]">
                    UGT Sanidad Castilla y León · Boletín 29 de diciembre de 2026
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPreview(true)}
                  className="self-start sm:self-center inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#E4E1DB] bg-[#FAF9F7] hover:bg-[#F1EEE9] text-sm font-medium text-[#171614] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Abrir documento</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ section */}
      <section id="consultas" className="py-12 lg:py-16 border-t border-[#E4E1DB]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <h2 className="text-2xl lg:text-[28px] font-semibold tracking-tight text-[#171614] [text-wrap:balance]">
              Preguntas frecuentes
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#5C5954]">
              Respuestas breves sobre la aplicación del Decreto 30/2026 para el personal de SACYL.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#E4E1DB] border-t border-b border-[#E4E1DB]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="text-[15px] font-semibold text-[#171614] group-hover:text-[#B8121B] transition-colors">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#5C5954] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#B8121B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-8 text-sm leading-relaxed text-[#5C5954]">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
