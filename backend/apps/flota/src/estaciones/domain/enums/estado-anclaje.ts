export const EstadoAnclaje = {
  HABILITADO: 'HABILITADO',
  INHABILITADO: 'INHABILITADO',
} as const;

export type EstadoAnclaje = (typeof EstadoAnclaje)[keyof typeof EstadoAnclaje];
