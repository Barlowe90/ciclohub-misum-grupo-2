import { Station } from '../ciclohub/ciclohub.types';

export interface StationWithSubscription extends Station {
  subscribed: boolean;
}

export interface StationsList {
  stations: StationWithSubscription[];
  subscribedCount: number;
}
