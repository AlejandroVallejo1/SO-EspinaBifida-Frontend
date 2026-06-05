/** Respuesta de `GET /estadisticas/resumen` (snake_case del backend). */

export type ConteoEtiqueta = {
  etiqueta: string;
  total: number;
};

export type PuntoSerieMensual = {
  anio: number;
  mes: number;
  etiqueta: string;
  personas_atendidas: number;
};

export type EstadisticasResumen = {
  fecha_referencia: string;
  id_estado_residencia_filtro: number | null;
  ciudad_filtro: string | null;
  pacientes_activos: number;
  nuevos_ingresos_mes: number;
  total_beneficiarios_elegibles: number;
  personas_atendidas_por_mes: PuntoSerieMensual[];
  distribucion_genero: ConteoEtiqueta[];
  distribucion_etapa_vida: ConteoEtiqueta[];
  residencia_nl_vs_foraneos: ConteoEtiqueta[];
  distribucion_municipio: ConteoEtiqueta[];
  curp_por_entidad_nacimiento: ConteoEtiqueta[];
  nacionalidad_curp: ConteoEtiqueta[];
  nota_municipio: string;
};
