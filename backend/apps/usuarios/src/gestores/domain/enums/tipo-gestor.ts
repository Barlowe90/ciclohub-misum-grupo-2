export const TipoGestor = {
  AYUNTAMIENTO: 'AYUNTAMIENTO',
  ENTIDAD_URBANISTICA: 'ENTIDAD_URBANISTICA',
  OTRO: 'OTRO',
} as const;

export type TipoGestor = (typeof TipoGestor)[keyof typeof TipoGestor];
