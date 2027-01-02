import { Bicycle, Station } from '../ciclohub/ciclohub.types';

export interface StationWithSubscription extends Station {
  subscribed: boolean;
}

export interface StationsList {
  stations: StationWithSubscription[];
  subscribedCount: number;
}

export interface StationDetail {
  station: StationWithSubscription;
  bicycles: Bicycle[];
  enTransito: Bicycle[];
  /** Por qué no se puede recoger o depositar; `null` si se puede. */
  motivoNoRecoger: string | null;
  motivoNoDepositar: string | null;
}
