export const EstadoBicicleta = {
  DISPONIBLE: 'DISPONIBLE',
  RESERVADA: 'RESERVADA',
  ALQUILADA: 'ALQUILADA',
  AVERIADA: 'AVERIADA',
  EN_TRASLADO: 'EN_TRASLADO',
  PENDIENTE_BAJA: 'PENDIENTE_BAJA',
  BAJA: 'BAJA',
} as const;

export type EstadoBicicleta = (typeof EstadoBicicleta)[keyof typeof EstadoBicicleta];
