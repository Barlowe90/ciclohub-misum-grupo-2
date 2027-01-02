import { HttpStatus } from '@nestjs/common';
import { HTTP_STATUS as STATIONS_HTTP_STATUS, StationsError } from '../stations/stations.errors';

export type PickupError = {
  tipo:
    | 'ESTACION_SIN_INSCRIPCION'
    | 'ESTACION_NO_OPERATIVA'
    | 'BICICLETA_NO_ENCONTRADA'
    | 'BICICLETA_NO_DISPONIBLE';
  mensaje: string;
};

export type TransfersError = StationsError | PickupError;

/** Código HTTP correspondiente a cada error. */
export const HTTP_STATUS: Record<TransfersError['tipo'], HttpStatus> = {
  ...STATIONS_HTTP_STATUS,
  ESTACION_SIN_INSCRIPCION: HttpStatus.FORBIDDEN,
  ESTACION_NO_OPERATIVA: HttpStatus.CONFLICT,
  BICICLETA_NO_ENCONTRADA: HttpStatus.NOT_FOUND,
  BICICLETA_NO_DISPONIBLE: HttpStatus.CONFLICT,
};
