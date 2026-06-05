import { useCallback, useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  MapPin,
  TrendingUp,
  ArrowRight,
  Loader2,
  RefreshCw,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import {
  downloadEstadisticasExport,
  fetchEstadisticasResumen,
  fetchMunicipiosCiudad,
} from "@api/statistics";
import { ESTADOS_MEXICO } from "@constants/estadosMexico";
import BarChart from "@components/BarChart";
import DistribucionBarras from "@components/DistribucionBarras";
import StatsCard from "@components/StatsCard";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type { EstadisticasResumen } from "@schemas/statistics";

export default function DashboardPage() {
  const [idEstado, setIdEstado] = useState<string>("");
  const [ciudad, setCiudad] = useState("");
  const [fechaRef, setFechaRef] = useState("");
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [stats, setStats] = useState<EstadisticasResumen | null>(null);
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);

  const idEstadoNum = idEstado === "" ? undefined : Number(idEstado);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const list = await fetchMunicipiosCiudad(idEstadoNum);
        if (!cancelled) {
          setMunicipios(list);
          setCiudad((c) => (c && list.includes(c) ? c : ""));
        }
      } catch {
        if (!cancelled) {
          setMunicipios([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idEstadoNum]);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await fetchEstadisticasResumen({
        fecha_referencia: fechaRef.trim() || undefined,
        id_estado_residencia: idEstadoNum,
        ciudad: ciudad.trim() || undefined,
      });
      setStats(data);
    } catch (e) {
      setStats(null);
      setStatsError(getUserFriendlyErrorMessage(e, "No se pudieron cargar las estadísticas."));
    } finally {
      setStatsLoading(false);
    }
  }, [fechaRef, idEstadoNum, ciudad]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const triggerExport = async (format: "pdf" | "xlsx") => {
    setExporting(format);
    try {
      const { blob, filename } = await downloadEstadisticasExport(format, {
        fecha_referencia: fechaRef.trim() || undefined,
        id_estado_residencia: idEstadoNum,
        ciudad: ciudad.trim() || undefined,
      });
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
      window.alert(getUserFriendlyErrorMessage(e, "No se pudo exportar el reporte."));
    } finally {
      setExporting(null);
    }
  };

  const chartMeses =
    stats?.personas_atendidas_por_mes.map((p) => ({
      label: p.etiqueta,
      value: p.personas_atendidas,
    })) ?? [];

  return (
    <>
      <div className="space-y-6 mb-7">
        <div className="p-4 px-6 bg-white rounded-[20px] border-2 border-aebnl-border">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-extrabold text-aebnl-primary">Estadísticas</h2>
              <p className="text-[13px] text-aebnl-text-muted mt-0.5 max-w-2xl">
                Resumen de beneficiarios confirmados (no incluye pre-registro). Puedes filtrar por
                estado y municipio según el domicilio registrado.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void triggerExport("pdf")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {exporting === "pdf" ? <Loader2 className="animate-spin" size={16} /> : <FileText size={16} />}
                Exportar PDF
              </button>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={() => void triggerExport("xlsx")}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-aebnl-bg font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {exporting === "xlsx" ? <Loader2 className="animate-spin" size={16} /> : <FileSpreadsheet size={16} />}
                Exportar Excel
              </button>
              <button
                type="button"
                onClick={() => void loadStats()}
                disabled={statsLoading}
                className="px-4 py-2 rounded-[10px] border border-aebnl-border bg-white font-bold text-[13px]
                           cursor-pointer flex items-center gap-2 disabled:opacity-50"
              >
                {statsLoading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />}
                Actualizar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4 mb-2">
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Estado de residencia
              </label>
              <select
                className="input text-sm py-2 min-w-[200px]"
                value={idEstado}
                onChange={(e) => {
                  setIdEstado(e.target.value);
                  setCiudad("");
                }}
              >
                <option value="">Todos</option>
                {ESTADOS_MEXICO.map((e) => (
                  <option key={e.id} value={String(e.id)}>
                    {e.nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Municipio / localidad (ciudad)
              </label>
              <select
                className="input text-sm py-2 min-w-[220px]"
                value={ciudad}
                onChange={(e) => setCiudad(e.target.value)}
              >
                <option value="">Todos en el estado</option>
                {municipios.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-aebnl-text-muted uppercase mb-1">
                Fecha referencia
              </label>
              <input
                type="date"
                className="input text-sm py-2"
                value={fechaRef}
                onChange={(e) => setFechaRef(e.target.value)}
              />
            </div>
          </div>
          <p className="text-[12px] text-aebnl-text-muted">{stats?.nota_municipio}</p>

          {statsError && (
            <div className="mt-4 text-sm text-aebnl-danger bg-aebnl-bg rounded-xl px-4 py-3">{statsError}</div>
          )}
          {statsLoading && !stats && (
            <div className="flex items-center gap-2 text-sm text-aebnl-text-muted py-10 justify-center">
              <Loader2 className="animate-spin" size={20} /> Cargando indicadores…
            </div>
          )}

          {statsLoading && stats && (
            <p className="text-[12px] text-aebnl-accent font-semibold mb-2">Actualizando indicadores…</p>
          )}

          {stats && (
            <>
              <p className="text-[12px] text-aebnl-text-muted mb-4">
                Datos al <span className="font-mono font-semibold">{stats.fecha_referencia}</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <StatsCard
                  label="En el padrón"
                  value={stats.total_beneficiarios_elegibles}
                  icon={<MapPin size={28} />}
                  trend="Confirmados, sin pre-registro"
                  info="Cuenta a todas las personas confirmadas en la zona que seleccionaste."
                  accentColor="border-l-aebnl-primary"
                  trendColor="text-aebnl-text-muted"
                />
                <StatsCard
                  label="Con membresía al corriente"
                  value={stats.pacientes_activos}
                  icon={<Users size={28} />}
                  trend="Pueden recibir atención hoy"
                  info="Es el grupo que puede recibir atención hoy porque su membresía está vigente."
                  accentColor="border-l-aebnl-success"
                  trendColor="text-aebnl-text-muted"
                />
                <StatsCard
                  label="Nuevos ingresos (mes)"
                  value={stats.nuevos_ingresos_mes}
                  icon={<UserPlus size={28} />}
                  trend="Por fecha de alta"
                  info="Beneficiarios confirmados dados de alta en el mes de la fecha de referencia."
                  accentColor="border-l-aebnl-accent"
                />
                <StatsCard
                  label="Promedio personas/mes"
                  value={
                    stats.personas_atendidas_por_mes.length
                      ? Math.round(
                          stats.personas_atendidas_por_mes.reduce(
                            (acc, p) => acc + p.personas_atendidas,
                            0,
                          ) / stats.personas_atendidas_por_mes.length,
                        )
                      : 0
                  }
                  icon={<TrendingUp size={28} />}
                  trend="En la tendencia de 12 meses"
                  info="Promedio de personas únicas atendidas por mes en los últimos 12 meses; cada folio cuenta una sola vez por mes."
                  accentColor="border-l-aebnl-gold"
                  trendColor="text-aebnl-gold"
                />
              </div>

              <div className="card mb-6">
                <div className="card-header">
                  <span className="card-title">Personas atendidas por mes (12 meses)</span>
                  <span className="text-xs text-aebnl-text-muted">Cada folio cuenta una sola vez por mes</span>
                </div>
                <div className="p-6">
                  {chartMeses.length > 0 ? (
                    <BarChart data={chartMeses} />
                  ) : (
                    <p className="text-sm text-aebnl-text-muted text-center">Sin datos de servicios en el periodo.</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <DistribucionBarras
                  titulo="Distribución por municipio / ciudad"
                  items={stats.distribucion_municipio}
                  vacio="Sin municipios registrados."
                />
                <DistribucionBarras
                  titulo="Etapas de vida"
                  items={stats.distribucion_etapa_vida}
                  vacio="Sin datos de edad."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <DistribucionBarras
                  titulo="Género"
                  items={stats.distribucion_genero}
                  vacio="Sin datos de género."
                />
                <DistribucionBarras
                  titulo="Residencia: N.L. vs foráneos"
                  items={stats.residencia_nl_vs_foraneos}
                  vacio="Sin datos de residencia."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <DistribucionBarras
                  titulo="CURP — entidad de nacimiento"
                  items={stats.curp_por_entidad_nacimiento}
                  vacio="Sin datos de CURP."
                />
                <DistribucionBarras
                  titulo="Nacionalidad (según código CURP)"
                  items={stats.nacionalidad_curp}
                  vacio="Sin datos."
                />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card mb-7">
        <div className="card-header">
          <span className="card-title">Beneficiarios recientes</span>
          <span className="card-link flex items-center gap-1">
            Ver todos <ArrowRight size={14} />
          </span>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="table-header">Beneficiario</th>
              <th className="table-header">CURP</th>
              <th className="table-header">Diagnóstico</th>
              <th className="table-header">Membresía</th>
              <th className="table-header">Última visita</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={5} className="table-cell text-center text-aebnl-text-muted">
                Sin registros recientes.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
