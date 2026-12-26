import { Estacion } from '../../../domain/aggregates/estacion';
import { EstacionEntity } from './estacion.entity';
import { PuntoAnclajeEntity } from './punto-anclaje.entity';

export const EstacionMapper = {
  aEntidad(estacion: Estacion): EstacionEntity {
    return {
      id: estacion.id,
      gestorId: estacion.gestorId,
      direccion: estacion.direccion,
      lat: estacion.ubicacion.lat,
      lon: estacion.ubicacion.lon,
      estado: estacion.estado,
    };
  },

  aPuntosAnclaje(estacion: Estacion): PuntoAnclajeEntity[] {
    return estacion.puntosAnclaje.map((punto) => ({
      id: punto.id,
      estacionId: estacion.id,
      numero: punto.numero,
      estado: punto.estado,
      bicicletaId: punto.bicicletaId ?? null,
    }));
  },
};
