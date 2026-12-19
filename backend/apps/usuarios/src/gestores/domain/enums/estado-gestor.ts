export const EstadoGestor = {
  ACTIVO: 'ACTIVO',
  SUSPENDIDO: 'SUSPENDIDO',
  BAJA: 'BAJA',
} as const;

export type EstadoGestor = (typeof EstadoGestor)[keyof typeof EstadoGestor];
