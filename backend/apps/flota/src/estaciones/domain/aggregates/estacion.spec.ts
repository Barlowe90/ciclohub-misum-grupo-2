import { DatoObligatorioError, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoAnclaje } from '../enums/estado-anclaje';
import { EstadoEstacion } from '../enums/estado-estacion';
import {
  BicicletaYaAncladaError,
  CapacidadInvalidaError,
  EstacionSinAnclajesLibresError,
} from '../errors/estacion.errors';
import { BicicletaAnclada, EstacionLlena, EstacionRegistrada } from '../events/estacion.events';
import { Coordenadas } from '../value-objects/coordenadas';
import { Estacion, RegistrarEstacionDatos } from './estacion';
import { PuntoAnclaje } from '../entities/punto-anclaje';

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

  describe('anclar bicicleta', () => {
    const estacionVacia = (capacidad = 3): Estacion => {
      const estacion = registrada({ capacidad });

      estacion.extraerEventos();

      return estacion;
    };

    const reconstruir = (
      puntos: PuntoAnclaje[],
      estado: EstadoEstacion = EstadoEstacion.OPERATIVA,
    ): Estacion =>
      Estacion.reconstruir({
        id: DATOS.id,
        gestorId: DATOS.gestorId,
        ubicacion: DATOS.ubicacion,
        direccion: DATOS.direccion,
        estado,
        puntosAnclaje: puntos,
      });

    const ocupacion = (estacion: Estacion) =>
      estacion.puntosAnclaje.map((punto) => punto.bicicletaId);

    it('ancla una bicicleta y reduce en uno los anclajes libres', () => {
      const estacion = estacionVacia();

      const resultado = estacion.anclar('bicicleta-1', AHORA);

      expect(resultado.isRight()).toBe(true);
      expect(estacion.tieneBicicleta('bicicleta-1')).toBe(true);
      expect(estacion.anclajesLibres()).toBe(2);
      expect(estacion.capacidad).toBe(3);
      expect(estacion.estaLlena()).toBe(false);

      const ocupados = estacion.puntosAnclaje.filter((punto) => punto.estaOcupado());

      expect(ocupados).toHaveLength(1);
      expect(ocupados[0].bicicletaId).toBe('bicicleta-1');

      expect(estacion.extraerEventos()).toEqual([
        new BicicletaAnclada('estacion-1', AHORA, 'bicicleta-1', ocupados[0].id),
      ]);
    });

    it.each([1, 10])(
      'permite ocupar el último anclaje de una estación de capacidad %d',
      (capacidad) => {
        const estacion = estacionVacia(capacidad);

        for (let i = 1; i < capacidad; i++) {
          expect(estacion.anclar(`bicicleta-${i}`, AHORA).isRight()).toBe(true);
        }

        estacion.extraerEventos();

        expect(estacion.anclajesLibres()).toBe(1);

        const resultado = estacion.anclar('bicicleta-final', AHORA);

        expect(resultado.isRight()).toBe(true);
        expect(estacion.tieneBicicleta('bicicleta-final')).toBe(true);
        expect(estacion.anclajesLibres()).toBe(0);
        expect(estacion.estaLlena()).toBe(true);

        const eventos = estacion.extraerEventos();

        expect(eventos).toHaveLength(2);
        expect(eventos).toContainEqual(new EstacionLlena('estacion-1', AHORA, 'gestor-1'));
        expect(eventos.filter((evento) => evento instanceof BicicletaAnclada)).toHaveLength(1);
      },
    );

    it('rechaza una bicicleta cuando la estación está llena', () => {
      const estacion = estacionVacia(1);

      expect(estacion.anclar('bicicleta-1', AHORA).isRight()).toBe(true);

      estacion.extraerEventos();

      const antes = ocupacion(estacion);

      const resultado = estacion.anclar('bicicleta-2', AHORA);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionSinAnclajesLibresError);
      expect(ocupacion(estacion)).toEqual(antes);
      expect(estacion.anclajesLibres()).toBe(0);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });

    it('rechaza anclar dos veces la misma bicicleta aunque haya espacio', () => {
      const estacion = estacionVacia();

      expect(estacion.anclar('bicicleta-1', AHORA).isRight()).toBe(true);

      estacion.extraerEventos();

      const antes = ocupacion(estacion);

      const resultado = estacion.anclar('bicicleta-1', AHORA);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(BicicletaYaAncladaError);
      expect(ocupacion(estacion)).toEqual(antes);
      expect(estacion.anclajesLibres()).toBe(2);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });

    it.each([EstadoEstacion.CERRADA_TEMPORAL, EstadoEstacion.BAJA])(
      'rechaza el alta en una estación en estado %s',
      (estado) => {
        const estacion = reconstruir([PuntoAnclaje.crear('punto-1', 1)], estado);

        const resultado = estacion.anclar('bicicleta-1', AHORA);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
        expect(estacion.tieneBicicleta('bicicleta-1')).toBe(false);
        expect(estacion.estado).toBe(estado);
        expect(estacion.extraerEventos()).toHaveLength(0);
      },
    );

    it('utiliza un anclaje habilitado e ignora los inhabilitados', () => {
      const inhabilitado = PuntoAnclaje.reconstruir({
        id: 'punto-1',
        numero: 1,
        estado: EstadoAnclaje.INHABILITADO,
      });

      const habilitado = PuntoAnclaje.crear('punto-2', 2);

      const estacion = reconstruir([inhabilitado, habilitado]);

      expect(estacion.anclajesLibres()).toBe(1);

      const resultado = estacion.anclar('bicicleta-1', AHORA);

      expect(resultado.isRight()).toBe(true);
      expect(inhabilitado.bicicletaId).toBeUndefined();
      expect(habilitado.bicicletaId).toBe('bicicleta-1');
      expect(estacion.anclajesLibres()).toBe(0);
      expect(estacion.capacidad).toBe(2);
    });

    it('rechaza el alta cuando todos los anclajes están inhabilitados', () => {
      const punto = PuntoAnclaje.reconstruir({
        id: 'punto-1',
        numero: 1,
        estado: EstadoAnclaje.INHABILITADO,
      });

      const estacion = reconstruir([punto]);

      const resultado = estacion.anclar('bicicleta-1', AHORA);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionSinAnclajesLibresError);
      expect(punto.bicicletaId).toBeUndefined();
      expect(estacion.anclajesLibres()).toBe(0);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });

    it.each([undefined, '   ', 123])(
      'rechaza un identificador de bicicleta inválido: %p',
      (identificador) => {
        const estacion = estacionVacia();

        const resultado = estacion.anclar(identificador as unknown as string, AHORA);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
        expect(estacion.anclajesLibres()).toBe(3);
        expect(ocupacion(estacion)).toEqual([undefined, undefined, undefined]);
        expect(estacion.extraerEventos()).toHaveLength(0);
      },
    );
  });

  describe('desanclar bicicleta', () => {
    it('libera solo el anclaje de esa bicicleta', () => {
      const estacion = registrada();
      estacion.anclar('bicicleta-1', AHORA);
      estacion.anclar('bicicleta-2', AHORA);

      estacion.desanclar('bicicleta-1');

      expect(estacion.tieneBicicleta('bicicleta-1')).toBe(false);
      expect(estacion.tieneBicicleta('bicicleta-2')).toBe(true);
    });
  });
});
