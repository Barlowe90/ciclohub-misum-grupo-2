import { DatoObligatorioError } from '@app/shared-kernel';
import { EstadoAnclaje } from '../enums/estado-anclaje';
import { EstadoEstacion } from '../enums/estado-estacion';
import { CapacidadInvalidaError } from '../errors/estacion.errors';
import { EstacionRegistrada } from '../events/estacion.events';
import { Coordenadas } from '../value-objects/coordenadas';
import { Estacion, RegistrarEstacionDatos } from './estacion';

const AHORA = new Date('2026-12-27T10:00:00Z');
const DATOS: RegistrarEstacionDatos = {
  id: 'estacion-1',
  gestorId: 'gestor-1',
  ubicacion: Coordenadas.reconstruir(37.9834, -1.1299),
  direccion: 'Gran Vía 1, Murcia',
  capacidad: 3,
};

const registrar = (cambios: Partial<RegistrarEstacionDatos> = {}) => {
  let siguiente = 1;
  return Estacion.registrar({ ...DATOS, ...cambios }, () => `punto-${siguiente++}`, AHORA);
};

const registrada = (cambios: Partial<RegistrarEstacionDatos> = {}): Estacion => {
  const resultado = registrar(cambios);
  if (resultado.isLeft()) {
    throw resultado.value;
  }
  return resultado.value;
};

describe('Estacion', () => {
  it('se registra operativa y se vinculada a su gestor', () => {
    const estacion = registrada();

    expect(estacion.id).toBe('estacion-1');
    expect(estacion.gestorId).toBe('gestor-1');
    expect(estacion.direccion).toBe('Gran Vía 1, Murcia');
    expect(estacion.ubicacion).toBe(DATOS.ubicacion);
    expect(estacion.estado).toBe(EstadoEstacion.OPERATIVA);
  });

  it('crea el máximo de puntos de anclaje, numerados, habilitados y vacíos', () => {
    const estacion = registrada();

    expect(estacion.capacidad).toBe(3);
    expect(
      estacion.puntosAnclaje.map(({ id, numero, estado, bicicletaId }) => ({
        id,
        numero,
        estado,
        bicicletaId,
      })),
    ).toEqual([
      { id: 'punto-1', numero: 1, estado: EstadoAnclaje.HABILITADO, bicicletaId: undefined },
      { id: 'punto-2', numero: 2, estado: EstadoAnclaje.HABILITADO, bicicletaId: undefined },
      { id: 'punto-3', numero: 3, estado: EstadoAnclaje.HABILITADO, bicicletaId: undefined },
    ]);
  });

  it('registra el evento del alta', () => {
    const eventos = registrada().extraerEventos();

    expect(eventos).toEqual([new EstacionRegistrada('estacion-1', AHORA, 'gestor-1', 3)]);
  });

  it('acepta una capacidad de un solo punto de anclaje', () => {
    expect(registrada({ capacidad: 1 }).capacidad).toBe(1);
  });

  it.each([0, -1, 2.5, NaN])('rechaza una capacidad de %d', (capacidad) => {
    const resultado = registrar({ capacidad });

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(CapacidadInvalidaError);
  });

  it('quita los espacios sobrantes de la dirección', () => {
    expect(registrada({ direccion: '  Gran Vía 1 ' }).direccion).toBe('Gran Vía 1');
  });

  it.each(['id', 'gestorId', 'direccion'])('rechaza el campo %s vacío', (campo) => {
    const resultado = registrar({ [campo]: '   ' });

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toEqual(new DatoObligatorioError(campo));
  });
});
