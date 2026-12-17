export const EstadoCodigo = {
  EMITIDO: 'EMITIDO',
  USADO: 'USADO',
  REVOCADO: 'REVOCADO',
  EXPIRADO: 'EXPIRADO',
} as const;

export type EstadoCodigo = (typeof EstadoCodigo)[keyof typeof EstadoCodigo];
