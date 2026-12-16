export const EstadoAdministrador = {
  ACTIVO: 'ACTIVO',
  BAJA: 'BAJA',
} as const;

export type EstadoAdministrador = (typeof EstadoAdministrador)[keyof typeof EstadoAdministrador];
