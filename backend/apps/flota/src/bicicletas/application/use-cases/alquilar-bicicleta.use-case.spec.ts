import { left, Periodo, right } from '@app/shared-kernel';
import { Estacion } from '../../../estaciones/domain/aggregates/estacion';
import { PuntoAnclaje } from '../../../estaciones/domain/entities/punto-anclaje';
import { EstadoAnclaje } from '../../../estaciones/domain/enums/estado-anclaje';
import { EstadoEstacion } from '../../../estaciones/domain/enums/estado-estacion';
import { Coordenadas } from '../../../estaciones/domain/value-objects/coordenadas';
import { Bicicleta } from '../../domain/aggregates/bicicleta';
import { EstadoBicicleta } from '../../domain/enums/estado-bicicleta';
import { BicicletaNoEncontradaError } from '../../domain/errors/bicicleta.errors';
import { EstanciaBicicleta } from '../../domain/value-objects/estancia-bicicleta';
import { Alquilar } from '../ports/transaccion-alquiler.port';
import { AlquilarBicicletaUseCase } from './alquilar-bicicleta.use-case';

const ALTA = new Date('2026-12-28T10:00:00.000Z');
const AHORA = new Date('2026-12-30T10:00:00.000Z');
const COMMAND = {
  alquilerId: 'alquiler-1',
  gestorId: 'gestor-1',
  bicicletaId: 'bicicleta-1',
};

describe('AlquilarBicicletaUseCase', () => {
  let bicicleta: Bicicleta;
  let estacion: Estacion;
  let ejecutar: jest.Mock;
  let publicar: jest.Mock;
  let casoDeUso: AlquilarBicicletaUseCase;

  const crearBicicleta = (estado: EstadoBicicleta): Bicicleta =>
    Bicicleta.reconstruir({
      id: 'bicicleta-1',
      gestorId: 'gestor-1',
      codigo: 'BICI-001',
      modelo: 'Bici Cleta',
      fechaAlta: ALTA,
      estado,
      estancias: [EstanciaBicicleta.reconstruir('estacion-1', Periodo.abierto(ALTA))],
    });

  beforeEach(() => {
    bicicleta = crearBicicleta(EstadoBicicleta.DISPONIBLE);
    estacion = Estacion.reconstruir({
      id: 'estacion-1',
      gestorId: 'gestor-1',
      ubicacion: Coordenadas.reconstruir(37.9834, -1.1299),
      direccion: 'Espinardo, Murcia',
      estado: EstadoEstacion.OPERATIVA,
      puntosAnclaje: [
        PuntoAnclaje.reconstruir({
          id: 'punto-1',
          numero: 1,
          estado: EstadoAnclaje.HABILITADO,
          bicicletaId: 'bicicleta-1',
        }),
      ],
    });

    ejecutar = jest.fn((_bicicletaId: string, _gestorId: string, alquilar: Alquilar) => {
      const resultado = alquilar(bicicleta, estacion);
      return Promise.resolve(resultado.isLeft() ? resultado : right(bicicleta));
    });
    publicar = jest.fn().mockResolvedValue(undefined);
    casoDeUso = new AlquilarBicicletaUseCase({ ejecutar }, { publicar }, { ahora: () => AHORA });
  });

  it('alquila la bicicleta, libera su anclaje y avisa a operaciones', async () => {
    await casoDeUso.ejecutar(COMMAND);

    expect(ejecutar).toHaveBeenCalledWith('bicicleta-1', 'gestor-1', expect.any(Function));
    expect(bicicleta.estado).toBe(EstadoBicicleta.ALQUILADA);
    expect(estacion.tieneBicicleta('bicicleta-1')).toBe(false);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'flota.bicicleta.alquilada',
        alquilerId: 'alquiler-1',
        ocurridoEn: AHORA,
      }),
    ]);
  });

  it('deniega el alquiler de una bicicleta averiada y la deja anclada', async () => {
    bicicleta = crearBicicleta(EstadoBicicleta.AVERIADA);

    await casoDeUso.ejecutar(COMMAND);

    expect(estacion.tieneBicicleta('bicicleta-1')).toBe(true);
    expect(publicar).toHaveBeenCalledTimes(1);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'flota.alquiler.denegado',
        alquilerId: 'alquiler-1',
        motivo: 'BICICLETA_NO_DISPONIBLE',
      }),
    ]);
  });

  it('deniega el alquiler si la bicicleta no existe', async () => {
    ejecutar.mockResolvedValue(left(new BicicletaNoEncontradaError()));

    await casoDeUso.ejecutar(COMMAND);

    expect(publicar).toHaveBeenCalledTimes(1);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'flota.alquiler.denegado',
        alquilerId: 'alquiler-1',
        motivo: 'BICICLETA_NO_ENCONTRADA',
      }),
    ]);
  });
});
