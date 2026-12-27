import { DataError } from '../data/data.errors';
import { CicloHubError } from '../ciclohub/ciclohub.errors';

export type SubscriptionError = {
  tipo: 'ESTACION_NO_ENCONTRADA' | 'YA_INSCRITO';
  mensaje: string;
};

export type StationsError = DataError | CicloHubError | SubscriptionError;
