import { useCallback, useEffect, useMemo, useState } from "react";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import { FileText, Download, Loader2, RefreshCw, Users } from "lucide-react";
import {
  downloadPeriodServicesReport,
  getPeriodServicesReport,
} from "@api/periodServiceReport";
import type { PeriodServiceReportResponse } from "@schemas/periodServiceReport";
import {
  downloadReporteDemografico,
  fetchEntidadesFederativas,
  fetchMunicipiosCiudad,
  getReporteDemografico,
  type ReporteDemograficoQuery,
} from "@api/reporteDemografico";
import type {
  EntidadFederativaItem,
  ReporteDemograficoResponse,
} from "@schemas/reporteDemografico";

export default function ReportsPage() {
  const [periodoFechaDesde, setPeriodoFechaDesde] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [periodoFechaHasta, setPeriodoFechaHasta] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodoLoading, setPeriodoLoading] = useState(false);
  const [periodoError, setPeriodoError] = useState<string | null>(null);
  const [periodoReport, setPeriodoReport] = useState<PeriodServiceReportResponse | null>(null);
  const [periodoExporting, setPeriodoExporting] = useState<"pdf" | "excel" | null>(null);

  // HU-12: reporte demográfico
  const [demoEstadoId, setDemoEstadoId] = useState<number | "">("");
  const [demoMunicipio, setDemoMunicipio] = useState<string>("");
  const [demoFechaDesde, setDemoFechaDesde] = useState<string>("");
  const [demoFechaHasta, setDemoFechaHasta] = useState<string>("");
  const [demoEstados, setDemoEstados] = useState<EntidadFederativaItem[]>([]);
  const [demoMunicipios, setDemoMunicipios] = useState<string[]>([]);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [demoReport, setDemoReport] = useState<ReporteDemograficoResponse | null>(null);
  const [demoExporting, setDemoExporting] = useState<"pdf" | "excel" | null>(null);

  const demoQuery: ReporteDemograficoQuery = useMemo(
    () => ({
      id_estado_residencia: demoEstadoId === "" ? undefined : Number(demoEstadoId),
      municipio: demoMunicipio || undefined,
      fecha_desde: demoFechaDesde || undefined,
      fecha_hasta: demoFechaHasta || undefined,
    }),
    [demoEstadoId, demoMunicipio, demoFechaDesde, demoFechaHasta],
  );

  useEffect(() => {
    let cancel = false;
    fetchEntidadesFederativas()
      .then((rows) => {
        if (!cancel) setDemoEstados(rows);
      })
      .catch(() => {
        if (!cancel) setDemoEstados([]);
      });
    return () => {
      cancel = true;
    };
  }, []);

  useEffect(() => {
    let cancel = false;
    fetchMunicipiosCiudad(demoEstadoId === "" ? undefined : Number(demoEstadoId))
      .then((rows) => {
        if (!cancel) setDemoMunicipios(rows);
      })
      .catch(() => {
        if (!cancel) setDemoMunicipios([]);
      });
    return () => {
      cancel = true;
    };
  }, [demoEstadoId]);

  const loadDemoReport = useCallback(
    async (signal?: AbortSignal) => {
      if (demoQuery.fecha_desde && demoQuery.fecha_hasta && demoQuery.fecha_desde > demoQuery.fecha_hasta) {
        setDemoError("La fecha desde no puede ser mayor que la fecha hasta.");
        return;
      }
      setDemoLoading(true);
      setDemoError(null);
      try {
        const data = await getReporteDemografico(demoQuery, signal);
        if (signal?.aborted) return;
        setDemoReport(data);
      } catch (e) {
        if (signal?.aborted) return;
        setDemoReport(null);
        setDemoError(getUserFriendlyErrorMessage(e, "No se pudo generar el reporte demográfico."));
      } finally {
        if (!signal?.aborted) setDemoLoading(false);
      }
    },
    [demoQuery],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    void loadDemoReport(ctrl.signal);
    return () => ctrl.abort();
  }, [loadDemoReport]);

  const triggerExportDemo = async (format: "pdf" | "excel") => {
    setDemoExporting(format);
    setDemoError(null);
    try {
      const { blob, filename } = await downloadReporteDemografico(format, demoQuery);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setDemoError(getUserFriendlyErrorMessage(e, "No se pudo exportar el reporte demográfico."));
    } finally {
      setDemoExporting(null);
    }
  };

  const loadPeriodoReport = useCallback(async () => {
    if (!periodoFechaDesde || !periodoFechaHasta) {
      setPeriodoError("Selecciona fecha inicio y fecha fin.");
      return;
    }
    setPeriodoLoading(true);
    setPeriodoError(null);
    try {
      const data = await getPeriodServicesReport(periodoFechaDesde, periodoFechaHasta);
      setPeriodoReport(data);
    } catch (e) {
      setPeriodoReport(null);
      setPeriodoError(getUserFriendlyErrorMessage(e, "No se pudo generar el reporte por periodo."));
    } finally {
      setPeriodoLoading(false);
    }
  }, [periodoFechaDesde, periodoFechaHasta]);

  useEffect(() => {
    void loadPeriodoReport();
  }, [loadPeriodoReport]);

  const triggerExportPeriodo = async (format: "pdf" | "excel") => {
    if (!periodoFechaDesde || !periodoFechaHasta) {
      setPeriodoError("Selecciona fecha inicio y fecha fin.");
      return;
    }
    setPeriodoExporting(format);
    setPeriodoError(null);
    try {
      const blob = await downloadPeriodServicesReport(format, periodoFechaDesde, periodoFechaHasta);
      const ext = format === "pdf" ? "pdf" : "xlsx";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reporte_servicios_${periodoFechaDesde}_${periodoFechaHasta}.${ext}`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      setPeriodoError(getUserFriendlyErrorMessage(e, "No se pudo exportar el reporte por periodo."));
    } finally {
      setPeriodoExporting(null);
    }
  };

  return (
    <div className="w-full">
      <div className="space-y-6">
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary">Reporte por periodo configurable</h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5">
                Servicios otorgados por CURP con resumen de totales por tipo de servicio.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void triggerExportPeriodo("pdf")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading || periodoExporting !== null}
              >
                {periodoExporting === "pdf" ? <Loader2 className="animate-spin" size={16} /> : <FileText size={16} />}
                Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => void triggerExportPeriodo("excel")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading || periodoExporting !== null}
              >
                {periodoExporting === "excel" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => void loadPeriodoReport()}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={periodoLoading}
              >
                {periodoLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Fecha inicio</label>
              <input
                type="date"
                className="input text-sm py-2"
                value={periodoFechaDesde}
                onChange={(e) => setPeriodoFechaDesde(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">Fecha fin</label>
              <input
                type="date"
                className="input text-sm py-2"
                value={periodoFechaHasta}
                onChange={(e) => setPeriodoFechaHasta(e.target.value)}
              />
            </div>
          </div>

          {periodoError && (
            <div className="mb-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">{periodoError}</div>
          )}

          {periodoLoading && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-8 justify-center">
              <Loader2 className="animate-spin" size={20} /> Generando reporte…
            </div>
          )}

          {!periodoLoading && periodoReport && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">CURPs atendidos</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">{periodoReport.total_curps}</div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Total de servicios</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">{periodoReport.total_servicios}</div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Importe total periodo</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">{periodoReport.total_importe}</div>
                </div>
              </div>

              <div className="mb-2 text-xs text-aebnl-text-muted">
                Generado por: <strong>{periodoReport.usuario_generador}</strong> | Fecha de generación:{" "}
                <strong>{periodoReport.fecha_generacion.replace("T", " ").slice(0, 19)}</strong>
              </div>

              <div className="overflow-x-auto rounded-xl border border-aebnl-border mb-6">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                    <tr>
                      <th className="px-3 py-2">Tipo de servicio</th>
                      <th className="px-3 py-2 text-right">Servicios</th>
                      <th className="px-3 py-2 text-right">Cantidad</th>
                      <th className="px-3 py-2 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodoReport.resumen_por_tipo.map((row) => (
                      <tr key={row.tipo_servicio} className="border-t border-aebnl-border">
                        <td className="px-3 py-2">{row.descripcion_tipo_servicio}</td>
                        <td className="px-3 py-2 text-right">{row.total_servicios}</td>
                        <td className="px-3 py-2 text-right">{row.total_cantidad}</td>
                        <td className="px-3 py-2 text-right font-semibold">{row.total_importe}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="overflow-x-auto rounded-xl border border-aebnl-border">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                    <tr>
                      <th className="px-3 py-2">CURP</th>
                      <th className="px-3 py-2">Beneficiario</th>
                      <th className="px-3 py-2">Servicio</th>
                      <th className="px-3 py-2">Fecha</th>
                      <th className="px-3 py-2 text-right">Cant.</th>
                      <th className="px-3 py-2 text-right">Importe</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodoReport.curps_atendidos.flatMap((curpRow) =>
                      curpRow.servicios.map((svc, index) => (
                        <tr key={`${curpRow.curp}-${svc.fecha_servicio}-${index}`} className="border-t border-aebnl-border">
                          <td className="px-3 py-2 font-mono text-[12px]">{curpRow.curp}</td>
                          <td className="px-3 py-2">{curpRow.nombres_completos}</td>
                          <td className="px-3 py-2">{svc.descripcion_tipo_servicio}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{svc.fecha_servicio}</td>
                          <td className="px-3 py-2 text-right">{svc.cantidad}</td>
                          <td className="px-3 py-2 text-right font-semibold">{svc.importe_total}</td>
                        </tr>
                      )),
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* HU-12: Reporte demográfico de personas atendidas */}
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary flex items-center gap-2">
                <Users size={18} /> Reporte demográfico de personas atendidas
              </h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5">
                Beneficiarios atendidos clasificados por etapa de vida. Filtros por estado y
                municipio de residencia.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void triggerExportDemo("pdf")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading || demoExporting !== null}
              >
                {demoExporting === "pdf" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <FileText size={16} />
                )}
                Exportar PDF
              </button>
              <button
                type="button"
                onClick={() => void triggerExportDemo("excel")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading || demoExporting !== null}
              >
                {demoExporting === "excel" ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <Download size={16} />
                )}
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => void loadDemoReport()}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
                disabled={demoLoading}
              >
                {demoLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-4">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Estado de residencia
              </label>
              <select
                className="input text-sm py-2"
                value={demoEstadoId}
                onChange={(e) => {
                  const v = e.target.value;
                  setDemoEstadoId(v === "" ? "" : Number(v));
                  setDemoMunicipio("");
                }}
              >
                <option value="">Todos</option>
                {demoEstados.map((s) => (
                  <option key={s.id_entidad} value={s.id_entidad}>
                    {s.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Municipio
              </label>
              <select
                className="input text-sm py-2"
                value={demoMunicipio}
                onChange={(e) => setDemoMunicipio(e.target.value)}
              >
                <option value="">Todos</option>
                {demoMunicipios.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Atendidos desde
              </label>
              <input
                type="date"
                className="input text-sm py-2"
                value={demoFechaDesde}
                onChange={(e) => setDemoFechaDesde(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Atendidos hasta
              </label>
              <input
                type="date"
                className="input text-sm py-2"
                value={demoFechaHasta}
                onChange={(e) => setDemoFechaHasta(e.target.value)}
              />
            </div>
          </div>

          {demoError && (
            <div className="mb-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">
              {demoError}
            </div>
          )}

          {demoLoading && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-8 justify-center">
              <Loader2 className="animate-spin" size={20} /> Generando reporte demográfico…
            </div>
          )}

          {!demoLoading && demoReport && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Total personas atendidas</div>
                  <div className="text-xl font-extrabold text-aebnl-primary">
                    {demoReport.total_atendidos}
                  </div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Estado</div>
                  <div className="text-base font-extrabold text-aebnl-primary">
                    {demoReport.filtros.nombre_estado ?? "Todos"}
                  </div>
                </div>
                <div className="rounded-xl bg-aebnl-bg px-4 py-3">
                  <div className="text-xs text-aebnl-text-muted">Municipio</div>
                  <div className="text-base font-extrabold text-aebnl-primary">
                    {demoReport.filtros.municipio ?? "Todos"}
                  </div>
                </div>
              </div>

              <div className="mb-2 text-xs text-aebnl-text-muted">
                Generado por: <strong>{demoReport.usuario_generador}</strong> | Fecha de
                generación:{" "}
                <strong>{demoReport.fecha_generacion.replace("T", " ").slice(0, 19)}</strong> |
                Fecha de referencia (edad): <strong>{demoReport.fecha_referencia}</strong>
              </div>

              <div className="overflow-x-auto rounded-xl border border-aebnl-border mb-4">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-aebnl-bg text-aebnl-text-muted font-bold uppercase text-[11px]">
                    <tr>
                      <th className="px-3 py-2">Grupo poblacional</th>
                      <th className="px-3 py-2">Rango de edad</th>
                      <th className="px-3 py-2 text-right">Personas</th>
                      <th className="px-3 py-2 text-right">% del total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {demoReport.grupos.map((g) => {
                      const rango =
                        g.edad_max >= 200 ? `${g.edad_min}+ años` : `${g.edad_min}–${g.edad_max} años`;
                      return (
                        <tr key={g.clave} className="border-t border-aebnl-border">
                          <td className="px-3 py-2">{g.etiqueta}</td>
                          <td className="px-3 py-2 whitespace-nowrap">{rango}</td>
                          <td className="px-3 py-2 text-right font-semibold">{g.total}</td>
                          <td className="px-3 py-2 text-right">{g.porcentaje}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="text-[11px] text-aebnl-text-muted bg-aebnl-bg rounded-xl px-4 py-3 leading-relaxed">
                <strong>Aviso de confidencialidad:</strong> {demoReport.leyenda_confidencialidad}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
