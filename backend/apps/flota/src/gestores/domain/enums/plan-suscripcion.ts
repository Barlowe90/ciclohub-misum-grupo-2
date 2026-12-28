export const PlanSuscripcion = {
  BASICO: 'BASICO',
  PREMIUM: 'PREMIUM',
} as const;

export type PlanSuscripcion = (typeof PlanSuscripcion)[keyof typeof PlanSuscripcion];

export interface LimitesEstaciones {
  maxEstaciones: number;
  anclajesPorEstacion: number;
}

/** Límites que aplica flota al dar de alta estaciones; `null` = sin límites. */
export const LIMITES_ESTACIONES: Readonly<Record<PlanSuscripcion, LimitesEstaciones | null>> = {
  BASICO: { maxEstaciones: 10, anclajesPorEstacion: 10 },
  PREMIUM: null,
};

export const LIMITES_BICICLETAS: Readonly<Record<PlanSuscripcion, number | null>> = {
  BASICO: 100,
  PREMIUM: null,
};
