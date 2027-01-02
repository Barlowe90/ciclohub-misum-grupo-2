export type StationAvailability = 'DISPONIBLE' | 'SIN_BICIS' | 'SIN_HUECOS';

export interface Station {
  id: string;
  nombre: string;
  direccion: string;
  capacidad: number;
  bicisDisponibles: number;
  bicisAncladas: number;
  huecosLibres: number;
  disponibilidad: StationAvailability;
  operativa: boolean;
}

export interface Bicycle {
  id: string;
  modelo: string;
  estado: string;
}

export const BICYCLE_STATES = {
  available: 'DISPONIBLE',
  inTransit: 'EN_TRANSITO',
} as const;
