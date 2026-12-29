import { DatoObligatorioError, left } from '@app/shared-kernel';

import { GestorFlota } from '../../../gestores/domain/entities/gestor-flota';
import { PlanSuscripcion } from '../../../gestores/domain/enums/plan-suscripcion';
import {
  GestorNoActivoError,
  GestorNoEncontradoError,
  LimiteBicicletasSuperadoError,
} from '../../../gestores/domain/errors/gestor-flota.errors';

import { Estacion } from '../../../estaciones/domain/aggregates/estacion';
import { PuntoAnclaje } from '../../../estaciones/domain/entities/punto-anclaje';
import { EstadoAnclaje } from '../../../estaciones/domain/enums/estado-anclaje';
import { EstadoEstacion } from '../../../estaciones/domain/enums/estado-estacion';
import {
  EstacionNoEncontradaError,
  EstacionSinAnclajesLibresError,
} from '../../../estaciones/domain/errors/estacion.errors';
import { Coordenadas } from '../../../estaciones/domain/value-objects/coordenadas';

import { CodigoBicicletaDuplicadoError } from '../../domain/errors/bicicleta.errors';
import { EstadoBicicleta } from '../../domain/enums/estado-bicicleta';

import { RegistroBicicleta } from '../ports/registro-bicicleta.port';
import { RegistrarBicicletaUseCase } from './registrar-bicicleta.use-case';

const AHORA = new Date('2026-12-28T10:00:00Z');

const COMMAND = {
  gestorId: 'gestor-1',
  estacionId: 'estacion-1',
  codigo: 'BICI-001',
  modelo: 'Bicicleta urbana',
};

describe('RegistrarBicicletaUseCase', () => {
  let gestor: GestorFlota;
  let estacion: Estacion;
  let bicicletasActuales: number;
  let registrar: jest.Mock;
  let casoDeUso: RegistrarBicicletaUseCase;

  const crearGestor = (
    plan: PlanSuscripcion = PlanSuscripcion.BASICO,
    activo = true,
  ): GestorFlota =>
    GestorFlota.reconstruir({
      id: 'gestor-1',
      plan,
      activo,
    });

  const crearEstacion = (
    ocupados = 0,
    estado: EstadoEstacion = EstadoEstacion.OPERATIVA,
  ): Estacion =>
    Estacion.reconstruir({
      id: 'estacion-1',
      gestorId: 'gestor-1',
      ubicacion: Coordenadas.reconstruir(37.9834, -1.1299),
      direccion: 'Gran Vía 1, Murcia',
      estado,
      puntosAnclaje: Array.from({ length: 10 }, (_, indice) =>
        PuntoAnclaje.reconstruir({
          id: `punto-${indice + 1}`,
          numero: indice + 1,
          estado: EstadoAnclaje.HABILITADO,
          ...(indice < ocupados ? { bicicletaId: `bicicleta-existente-${indice + 1}` } : {}),
        }),
      ),
    });

  beforeEach(() => {
    gestor = crearGestor();
    estacion = crearEstacion();
    bicicletasActuales = 0;

    registrar = jest.fn((...args: Parameters<RegistroBicicleta['registrar']>) => {
      const crear = args[3];

      return Promise.resolve(crear(gestor, estacion, bicicletasActuales));
    });

    casoDeUso = new RegistrarBicicletaUseCase({ registrar }, { ahora: () => AHORA });
  });

  describe('alta válida', () => {
    it('registra la bicicleta y la ancla en la estación solicitada', async () => {
      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isRight()).toBe(true);

      if (resultado.isLeft()) {
        throw resultado.value;
      }

      const bicicleta = resultado.value;

      expect(bicicleta.id).toMatch(/^[0-9a-f-]{36}$/i);

      expect(bicicleta).toEqual({
        id: bicicleta.id,
        ...COMMAND,
        estado: EstadoBicicleta.DISPONIBLE,
        fechaAlta: AHORA,
      });

      expect(estacion.tieneBicicleta(bicicleta.id)).toBe(true);
      expect(estacion.anclajesLibres()).toBe(9);

      expect(registrar).toHaveBeenCalledTimes(1);
      expect(registrar).toHaveBeenCalledWith(
        COMMAND.gestorId,
        COMMAND.estacionId,
        COMMAND.codigo,
        expect.any(Function),
      );
    });

    it('permite registrar la bicicleta número 100 del plan Básico', async () => {
      bicicletasActuales = 99;

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isRight()).toBe(true);
      expect(estacion.anclajesLibres()).toBe(9);
    });

    it.each([100, 101])(
      'permite el alta Premium con %d bicicletas existentes',
      async (actuales) => {
        gestor = crearGestor(PlanSuscripcion.PREMIUM);
        bicicletasActuales = actuales;

        const resultado = await casoDeUso.ejecutar(COMMAND);

        expect(resultado.isRight()).toBe(true);
        expect(estacion.anclajesLibres()).toBe(9);
      },
    );
  });

  describe('restricciones del gestor', () => {
    it('rechaza el alta cuando el gestor Básico tiene 100 bicicletas', async () => {
      bicicletasActuales = 100;

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(LimiteBicicletasSuperadoError);
      expect(estacion.anclajesLibres()).toBe(10);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });

    it('rechaza el alta cuando el gestor está inactivo', async () => {
      gestor = crearGestor(PlanSuscripcion.BASICO, false);

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(GestorNoActivoError);
      expect(estacion.anclajesLibres()).toBe(10);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });
  });

  describe('restricciones de la bicicleta', () => {
    it.each(['codigo', 'modelo'])(
      'rechaza el alta cuando el campo %s está vacío',
      async (campo) => {
        const resultado = await casoDeUso.ejecutar({
          ...COMMAND,
          [campo]: '',
        });

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
        expect(estacion.anclajesLibres()).toBe(10);
        expect(estacion.extraerEventos()).toHaveLength(0);
      },
    );
  });

  describe('restricciones de la estación', () => {
    it('rechaza el alta cuando la estación está llena', async () => {
      estacion = crearEstacion(10);

      const antes = estacion.puntosAnclaje.map((punto) => punto.bicicletaId);

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionSinAnclajesLibresError);

      expect(estacion.puntosAnclaje.map((punto) => punto.bicicletaId)).toEqual(antes);

      expect(estacion.extraerEventos()).toHaveLength(0);
    });

    it('rechaza el alta cuando la estación está cerrada', async () => {
      estacion = crearEstacion(0, EstadoEstacion.CERRADA_TEMPORAL);

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isLeft()).toBe(true);
      expect(estacion.anclajesLibres()).toBe(10);
      expect(estacion.extraerEventos()).toHaveLength(0);
    });
  });

  describe('errores del puerto de registro', () => {
    it.each([
      new GestorNoEncontradoError('gestor-1'),
      new EstacionNoEncontradaError(),
      new CodigoBicicletaDuplicadoError(),
    ])('propaga el error de negocio %p', async (error) => {
      registrar.mockResolvedValue(left(error));

      const resultado = await casoDeUso.ejecutar(COMMAND);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBe(error);
    });

    it('propaga un error técnico inesperado de persistencia', async () => {
      const error = new Error('Error de conexión con la base de datos');

      registrar.mockRejectedValue(error);

      await expect(casoDeUso.ejecutar(COMMAND)).rejects.toBe(error);
    });
  });
});
