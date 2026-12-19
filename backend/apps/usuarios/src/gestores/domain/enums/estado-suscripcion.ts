export const EstadoSuscripcion = {
  ACTIVA: 'ACTIVA',
  EXPIRADA: 'EXPIRADA',
  CANCELADA: 'CANCELADA',
} as const;

export type EstadoSuscripcion = (typeof EstadoSuscripcion)[keyof typeof EstadoSuscripcion];
