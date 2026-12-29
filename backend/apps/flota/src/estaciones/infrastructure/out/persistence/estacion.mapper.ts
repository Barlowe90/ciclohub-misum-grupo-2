import { Estacion } from '../../../domain/aggregates/estacion';
import { EstacionEntity } from './estacion.entity';
import { PuntoAnclajeEntity } from './punto-anclaje.entity';
import { PuntoAnclaje } from '../../../domain/entities/punto-anclaje';
import { Coordenadas } from '../../../domain/value-objects/coordenadas';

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

  aDominio(estacion: EstacionEntity, puntos: PuntoAnclajeEntity[]): Estacion {
    return Estacion.reconstruir({
      id: estacion.id,
      gestorId: estacion.gestorId,
      direccion: estacion.direccion,
      ubicacion: Coordenadas.reconstruir(estacion.lat, estacion.lon),
      estado: estacion.estado,
      puntosAnclaje: puntos.map((punto) =>
        PuntoAnclaje.reconstruir({
          id: punto.id,
          numero: punto.numero,
          estado: punto.estado,
          bicicletaId: punto.bicicletaId ?? undefined,
        }),
      ),
    });
  },
};
