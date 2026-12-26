export const EstadoEstacion = {
  OPERATIVA: 'OPERATIVA',
  CERRADA_TEMPORAL: 'CERRADA_TEMPORAL',
  BAJA: 'BAJA',
} as const;

export type EstadoEstacion = (typeof EstadoEstacion)[keyof typeof EstadoEstacion];
