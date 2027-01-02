import { DataError } from '../data/data.errors';
import { CicloHubError } from '../ciclohub/ciclohub.errors';
import { HttpStatus } from '@nestjs/common';

export type SubscriptionError = {
  tipo: 'ESTACION_NO_ENCONTRADA' | 'YA_INSCRITO' | 'NO_INSCRITO';
  mensaje: string;
};

export type StationsError = DataError | CicloHubError | SubscriptionError;

/** Código HTTP correspondiente a cada error. */
export const HTTP_STATUS: Record<StationsError['tipo'], HttpStatus> = {
  SERVIDOR_DATOS_NO_DISPONIBLE: HttpStatus.SERVICE_UNAVAILABLE,
  CICLOHUB_NO_DISPONIBLE: HttpStatus.SERVICE_UNAVAILABLE,
  CONSULTA_INSCRIPCIONES_FALLIDA: HttpStatus.BAD_GATEWAY,
  CONSULTA_TRANSITO_FALLIDA: HttpStatus.BAD_GATEWAY,
  GUARDADO_TRANSITO_FALLIDO: HttpStatus.BAD_GATEWAY,
  GUARDADO_INSCRIPCION_FALLIDO: HttpStatus.BAD_GATEWAY,
  BORRADO_INSCRIPCION_FALLIDO: HttpStatus.BAD_GATEWAY,
  CONSULTA_ESTACIONES_FALLIDA: HttpStatus.BAD_GATEWAY,
  CONSULTA_BICICLETAS_FALLIDA: HttpStatus.BAD_GATEWAY,
  ACTUALIZACION_BICICLETA_FALLIDA: HttpStatus.BAD_GATEWAY,
  RESPUESTA_CICLOHUB_INVALIDA: HttpStatus.BAD_GATEWAY,
  ESTACION_NO_ENCONTRADA: HttpStatus.NOT_FOUND,
  YA_INSCRITO: HttpStatus.CONFLICT,
  NO_INSCRITO: HttpStatus.NOT_FOUND,
};
