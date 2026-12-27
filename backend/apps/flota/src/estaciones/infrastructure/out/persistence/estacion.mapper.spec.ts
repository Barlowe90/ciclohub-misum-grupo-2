import { Estacion } from '../../../domain/aggregates/estacion';
import { PuntoAnclaje } from '../../../domain/entities/punto-anclaje';
import { EstadoAnclaje } from '../../../domain/enums/estado-anclaje';
import { EstadoEstacion } from '../../../domain/enums/estado-estacion';
import { Coordenadas } from '../../../domain/value-objects/coordenadas';
import { EstacionMapper } from './estacion.mapper';

const estacion = Estacion.reconstruir({
  id: 'estacion-1',
  gestorId: 'gestor-1',
  direccion: 'Gran Vía 1, Murcia',
  ubicacion: Coordenadas.reconstruir(37.9834, -1.1299),
  estado: EstadoEstacion.CERRADA_TEMPORAL,
  puntosAnclaje: [
    PuntoAnclaje.crear('punto-1', 1),
    PuntoAnclaje.reconstruir({
      id: 'punto-2',
      numero: 2,
      estado: EstadoAnclaje.INHABILITADO,
      bicicletaId: 'bici-1',
    }),
  ],
});

describe('EstacionMapper', () => {
  it('convierte la estación en su fila', () => {
    expect(EstacionMapper.aEntidad(estacion)).toEqual({
      id: 'estacion-1',
      gestorId: 'gestor-1',
      direccion: 'Gran Vía 1, Murcia',
      lat: 37.9834,
      lon: -1.1299,
      estado: 'CERRADA_TEMPORAL',
    });
  });

  it('convierte cada punto de anclaje en una fila de esa estación', () => {
    expect(EstacionMapper.aPuntosAnclaje(estacion)).toEqual([
      {
        id: 'punto-1',
        estacionId: 'estacion-1',
        numero: 1,
        estado: 'HABILITADO',
        bicicletaId: null,
      },
      {
        id: 'punto-2',
        estacionId: 'estacion-1',
        numero: 2,
        estado: 'INHABILITADO',
        bicicletaId: 'bici-1',
      },
    ]);
  });
});
