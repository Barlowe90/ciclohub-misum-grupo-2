import { DataError } from '../data/data.errors';
import { CicloHubError } from '../ciclohub/ciclohub.errors';

export type StationsError = DataError | CicloHubError;
