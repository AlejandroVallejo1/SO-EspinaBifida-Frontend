export const REPORT_TIPO_SERVICIO = [
  "CONSULTA",
  "ESTUDIO",
  "MEDICAMENTO",
  "MATERIAL_CATETERISMO",
  "COMODATO_EQUIPO_MEDICO",
] as const;

export type ReportTipoServicio = (typeof REPORT_TIPO_SERVICIO)[number];

export type PeriodServiceReportServiceItem = {
  fecha_servicio: string;
  tipo_servicio: ReportTipoServicio;
  descripcion_tipo_servicio: string;
  descripcion_articulo: string;
  cantidad: number;
  importe_total: string;
};

export type PeriodServiceReportCurpRow = {
  curp: string;
  folio: number;
  nombres_completos: string;
  servicios: PeriodServiceReportServiceItem[];
  total_servicios: number;
  total_importe: string;
};

export type PeriodServiceReportTypeSummary = {
  tipo_servicio: ReportTipoServicio;
  descripcion_tipo_servicio: string;
  total_servicios: number;
  total_cantidad: number;
  total_importe: string;
};

export type PeriodServiceReportResponse = {
  fecha_desde: string;
  fecha_hasta: string;
  fecha_generacion: string;
  usuario_generador: string;
  curps_atendidos: PeriodServiceReportCurpRow[];
  resumen_por_tipo: PeriodServiceReportTypeSummary[];
  total_curps: number;
  total_servicios: number;
  total_importe: string;
};
