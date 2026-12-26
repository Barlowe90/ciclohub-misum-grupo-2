export const PlanSuscripcion = {
  BASICO: 'BASICO',
  PREMIUM: 'PREMIUM',
} as const;

export type PlanSuscripcion = (typeof PlanSuscripcion)[keyof typeof PlanSuscripcion];

export interface LimitesPlan {
  maxEstaciones: number;
  maxBicicletas: number;
  anclajesPorEstacion: number;
}

/** Límites de cada plan. Se definen en código y no se persisten; `null` = sin límites. */
export const LIMITES_PLAN: Readonly<Record<PlanSuscripcion, LimitesPlan | null>> = {
  BASICO: { maxEstaciones: 10, maxBicicletas: 100, anclajesPorEstacion: 10 },
  PREMIUM: null,
};
