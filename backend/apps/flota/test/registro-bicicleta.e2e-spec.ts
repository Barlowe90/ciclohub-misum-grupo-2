import { EventBus } from '@app/shared-kernel';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';

import { FlotaModule } from '../src/flota.module';

import { RegistrarBicicletaUseCase } from '../src/bicicletas/application/use-cases/registrar-bicicleta.use-case';
import { EstadoBicicleta } from '../src/bicicletas/domain/enums/estado-bicicleta';
import { BicicletaEntity } from '../src/bicicletas/infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from '../src/bicicletas/infrastructure/out/persistence/estancia-bicicleta.entity';

import { EstadoAnclaje } from '../src/estaciones/domain/enums/estado-anclaje';
import { EstadoEstacion } from '../src/estaciones/domain/enums/estado-estacion';
import { EstacionEntity } from '../src/estaciones/infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from '../src/estaciones/infrastructure/out/persistence/punto-anclaje.entity';

import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';
import { GestorFlotaEntity } from '../src/gestores/infrastructure/out/persistence/gestor-flota.entity';

import { Reloj } from '../src/shared/application/ports/reloj.port';

import { CodigoBicicletaDuplicadoError } from '../src/bicicletas/domain/errors/bicicleta.errors';
import {
  EstacionNoEncontradaError,
  EstacionSinAnclajesLibresError,
} from '../src/estaciones/domain/errors/estacion.errors';
import {
  GestorNoEncontradoError,
  LimiteBicicletasSuperadoError,
} from '../src/gestores/domain/errors/gestor-flota.errors';

const AHORA = new Date('2026-12-28T10:00:00Z');

describe('Registro de bicicletas (integración)', () => {
  let modulo: TestingModule;
  let dataSource: DataSource;
  let casoDeUso: RegistrarBicicletaUseCase;

  const crearGestor = async (
    plan: PlanSuscripcion = PlanSuscripcion.BASICO,
    activo = true,
  ): Promise<string> => {
    const id = randomUUID();

    await dataSource.getRepository(GestorFlotaEntity).insert({
      id,
      plan,
      activo,
    });

    return id;
  };

  const crearEstacion = async (gestorId: string, capacidad = 10): Promise<string> => {
    const id = randomUUID();

    await dataSource.getRepository(EstacionEntity).insert({
      id,
      gestorId,
      direccion: 'Estación de pruebas',
      lat: 37.9834,
      lon: -1.1299,
      estado: EstadoEstacion.OPERATIVA,
    });

    await dataSource.getRepository(PuntoAnclajeEntity).insert(
      Array.from({ length: capacidad }, (_, indice) => ({
        id: randomUUID(),
        estacionId: id,
        numero: indice + 1,
        estado: EstadoAnclaje.HABILITADO,
        bicicletaId: null,
      })),
    );

    return id;
  };

  const alta = (gestorId: string, estacionId: string, codigo = 'BICI-001') =>
    casoDeUso.ejecutar({
      gestorId,
      estacionId,
      codigo,
      modelo: 'Bicicleta urbana',
    });

  const estadoPersistido = async () => ({
    gestores: await dataSource.getRepository(GestorFlotaEntity).find({ order: { id: 'ASC' } }),

    estaciones: await dataSource.getRepository(EstacionEntity).find({ order: { id: 'ASC' } }),

    bicicletas: await dataSource.getRepository(BicicletaEntity).find({ order: { id: 'ASC' } }),

    estancias: await dataSource
      .getRepository(EstanciaBicicletaEntity)
      .find({ order: { id: 'ASC' } }),

    puntos: await dataSource.getRepository(PuntoAnclajeEntity).find({ order: { id: 'ASC' } }),
  });

  beforeAll(async () => {
    const baseLocal = process.env.DB_NAME === 'ciclohub_flota_test';

    const baseCI = process.env.GITHUB_ACTIONS === 'true' && process.env.DB_NAME === 'ciclohub';

    const hostLocal = ['localhost', '127.0.0.1'].includes(process.env.DB_HOST ?? '');

    if (!hostLocal || (!baseLocal && !baseCI)) {
      throw new Error('Las pruebas solo pueden ejecutarse sobre PostgreSQL de pruebas');
    }

    modulo = await Test.createTestingModule({
      imports: [FlotaModule],
    })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .overrideProvider(Reloj)
      .useValue({ ahora: () => AHORA })
      .compile();

    await modulo.init();

    dataSource = modulo.get(DataSource);
    casoDeUso = modulo.get(RegistrarBicicletaUseCase);
  });

  beforeEach(async () => {
    await dataSource.query(`
      TRUNCATE TABLE
        estancias_bicicleta,
        puntos_anclaje,
        bicicletas,
        estaciones,
        gestores_flota
    `);
  });

  afterAll(async () => {
    await modulo?.close();
  });

  it('persiste la bicicleta, su estancia y la ocupación del anclaje', async () => {
    const gestorId = await crearGestor();
    const estacionId = await crearEstacion(gestorId);

    const resultado = await casoDeUso.ejecutar({
      gestorId,
      estacionId,
      codigo: 'BICI-001',
      modelo: 'Bicicleta urbana',
    });

    expect(resultado.isRight()).toBe(true);

    if (resultado.isLeft()) {
      throw resultado.value;
    }

    const bicicletaId = resultado.value.id;

    // Comprobar la bicicleta persistida.
    const bicicletas = dataSource.getRepository(BicicletaEntity);

    const bicicleta = await bicicletas.findOneByOrFail({
      id: bicicletaId,
    });

    expect(bicicleta).toEqual({
      id: bicicletaId,
      gestorId,
      codigo: 'BICI-001',
      modelo: 'Bicicleta urbana',
      estado: EstadoBicicleta.DISPONIBLE,
      fechaAlta: AHORA,
      alquilerId: null,
    });

    expect(await bicicletas.count()).toBe(1);

    // Comprobar el historial de estaciones.
    const estancias = dataSource.getRepository(EstanciaBicicletaEntity);

    const historial = await estancias.findBy({ bicicletaId });

    expect(historial).toHaveLength(1);
    expect(historial[0]).toMatchObject({
      bicicletaId,
      estacionId,
      fechaInicio: AHORA,
      fechaFin: null,
    });

    // Comprobar la ocupación real de los anclajes.
    const puntos = await dataSource.getRepository(PuntoAnclajeEntity).findBy({ estacionId });

    expect(puntos).toHaveLength(10);

    expect(puntos.filter((punto) => punto.bicicletaId === bicicletaId)).toHaveLength(1);

    expect(puntos.filter((punto) => punto.bicicletaId === null)).toHaveLength(9);
  });

  describe('unicidad del código de bicicleta', () => {
    it.each([
      {
        caso: 'misma estación',
        otroGestor: false,
        otraEstacion: false,
      },
      {
        caso: 'otra estación del mismo gestor',
        otroGestor: false,
        otraEstacion: true,
      },
      {
        caso: 'estación de otro gestor',
        otroGestor: true,
        otraEstacion: true,
      },
    ])('rechaza un código duplicado: $caso', async ({ otroGestor, otraEstacion }) => {
      const gestorOrigen = await crearGestor();
      const estacionOrigen = await crearEstacion(gestorOrigen);

      const gestorDestino = otroGestor ? await crearGestor() : gestorOrigen;

      const estacionDestino = otraEstacion ? await crearEstacion(gestorDestino) : estacionOrigen;

      const primera = await alta(gestorOrigen, estacionOrigen, 'BICI-001');

      expect(primera.isRight()).toBe(true);

      const antes = await estadoPersistido();

      const resultado = await alta(gestorDestino, estacionDestino, 'BICI-001');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(CodigoBicicletaDuplicadoError);

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('aislamiento entre gestores', () => {
    it('rechaza el alta en una estación perteneciente a otro gestor', async () => {
      const gestorA = await crearGestor();
      const gestorB = await crearGestor();

      await crearEstacion(gestorA);
      const estacionB = await crearEstacion(gestorB);

      const antes = await estadoPersistido();

      const resultado = await alta(gestorA, estacionB, 'BICI-001');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionNoEncontradaError);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('rechaza el alta en una estación inexistente', async () => {
      const gestorId = await crearGestor();

      await crearEstacion(gestorId);

      const antes = await estadoPersistido();

      const resultado = await alta(gestorId, randomUUID(), 'BICI-001');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionNoEncontradaError);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('rechaza el alta de un gestor inexistente', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const antes = await estadoPersistido();

      const resultado = await alta(randomUUID(), estacionId, 'BICI-001');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('permite registrar bicicletas distintas en gestores independientes', async () => {
      const gestorA = await crearGestor();
      const gestorB = await crearGestor();

      const estacionA = await crearEstacion(gestorA);
      const estacionB = await crearEstacion(gestorB);

      const primera = await alta(gestorA, estacionA, 'BICI-001');
      const segunda = await alta(gestorB, estacionB, 'BICI-002');

      expect(primera.isRight()).toBe(true);
      expect(segunda.isRight()).toBe(true);

      const bicicletas = await dataSource
        .getRepository(BicicletaEntity)
        .find({ order: { codigo: 'ASC' } });

      expect(bicicletas).toHaveLength(2);

      expect(bicicletas[0]).toMatchObject({
        gestorId: gestorA,
        codigo: 'BICI-001',
      });

      expect(bicicletas[1]).toMatchObject({
        gestorId: gestorB,
        codigo: 'BICI-002',
      });

      const estancias = dataSource.getRepository(EstanciaBicicletaEntity);

      expect(
        await estancias.findOneByOrFail({
          bicicletaId: bicicletas[0].id,
        }),
      ).toMatchObject({ estacionId: estacionA });

      expect(
        await estancias.findOneByOrFail({
          bicicletaId: bicicletas[1].id,
        }),
      ).toMatchObject({ estacionId: estacionB });
    });
  });

  const ocuparAnclajes = async (
    gestorId: string,
    estacionId: string,
    cantidad: number,
  ): Promise<void> => {
    for (let i = 0; i < cantidad; i++) {
      const resultado = await alta(gestorId, estacionId, `OCUPADA-${i + 1}`);

      if (resultado.isLeft()) {
        throw resultado.value;
      }
    }
  };

  const crearBicicletasAlquiladas = async (
    gestorId: string,
    estacionId: string,
    cantidad: number,
  ): Promise<void> => {
    const fechaAlta = new Date('2026-12-27T08:00:00Z');
    const fechaAlquiler = new Date('2026-12-28T09:30:00Z');

    const bicicletas = Array.from({ length: cantidad }, (_, indice) => ({
      id: randomUUID(),
      gestorId,
      codigo: `PREVIA-${gestorId}-${indice + 1}`,
      modelo: 'Bicicleta previa',
      estado: EstadoBicicleta.ALQUILADA,
      fechaAlta,
    }));

    await dataSource.getRepository(BicicletaEntity).insert(bicicletas);

    await dataSource.getRepository(EstanciaBicicletaEntity).insert(
      bicicletas.map((bicicleta) => ({
        bicicletaId: bicicleta.id,
        estacionId,
        fechaInicio: fechaAlta,
        fechaFin: fechaAlquiler,
      })),
    );
  };

  describe('capacidad de la estación', () => {
    it('permite registrar una bicicleta en el último anclaje libre', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 9);

      const resultado = await alta(gestorId, estacionId);

      expect(resultado.isRight()).toBe(true);

      const puntos = await dataSource.getRepository(PuntoAnclajeEntity).findBy({ estacionId });

      expect(puntos).toHaveLength(10);
      expect(puntos.every((punto) => punto.bicicletaId !== null)).toBe(true);

      expect(await dataSource.getRepository(BicicletaEntity).count()).toBe(10);

      expect(await dataSource.getRepository(EstanciaBicicletaEntity).count()).toBe(10);
    });

    it('rechaza el alta cuando todos los anclajes están ocupados', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 10);

      const antes = await estadoPersistido();

      const resultado = await alta(gestorId, estacionId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionSinAnclajesLibresError);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('rechaza el alta si el único anclaje vacío está inhabilitado', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 9);

      const repositorio = dataSource.getRepository(PuntoAnclajeEntity);

      const puntos = await repositorio.findBy({ estacionId });

      const vacios = puntos.filter((punto) => punto.bicicletaId === null);

      expect(vacios).toHaveLength(1);

      await repositorio.update({ id: vacios[0].id }, { estado: EstadoAnclaje.INHABILITADO });

      const antes = await estadoPersistido();

      const resultado = await alta(gestorId, estacionId);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EstacionSinAnclajesLibresError);

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('límites del plan de suscripción', () => {
    it('permite registrar la bicicleta número 100 del plan Básico', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO);

      const estacionOrigen = await crearEstacion(gestorId);
      const estacionDestino = await crearEstacion(gestorId);

      await crearBicicletasAlquiladas(gestorId, estacionOrigen, 99);

      const resultado = await alta(gestorId, estacionDestino);

      expect(resultado.isRight()).toBe(true);

      expect(await dataSource.getRepository(BicicletaEntity).countBy({ gestorId })).toBe(100);
    });

    it('rechaza la bicicleta número 101 del plan Básico aunque haya anclajes libres', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO);

      const estacionOrigen = await crearEstacion(gestorId);
      const estacionDestino = await crearEstacion(gestorId);

      await crearBicicletasAlquiladas(gestorId, estacionOrigen, 100);

      const antes = await estadoPersistido();

      const resultado = await alta(gestorId, estacionDestino);

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(LimiteBicicletasSuperadoError);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it.each([100, 101])(
      'permite el alta Premium con %d bicicletas existentes',
      async (actuales) => {
        const gestorId = await crearGestor(PlanSuscripcion.PREMIUM);

        const estacionOrigen = await crearEstacion(gestorId);
        const estacionDestino = await crearEstacion(gestorId);

        await crearBicicletasAlquiladas(gestorId, estacionOrigen, actuales);

        const resultado = await alta(gestorId, estacionDestino);

        expect(resultado.isRight()).toBe(true);

        expect(await dataSource.getRepository(BicicletaEntity).countBy({ gestorId })).toBe(
          actuales + 1,
        );
      },
    );

    it('no contabiliza las bicicletas pertenecientes a otros gestores', async () => {
      const gestorA = await crearGestor(PlanSuscripcion.BASICO);
      const gestorB = await crearGestor(PlanSuscripcion.BASICO);

      const estacionA = await crearEstacion(gestorA);
      const estacionB = await crearEstacion(gestorB);

      await crearBicicletasAlquiladas(gestorA, estacionA, 99);
      await crearBicicletasAlquiladas(gestorB, estacionB, 100);

      const resultado = await alta(gestorA, estacionA);

      expect(resultado.isRight()).toBe(true);

      const bicicletas = dataSource.getRepository(BicicletaEntity);

      expect(await bicicletas.countBy({ gestorId: gestorA })).toBe(100);
      expect(await bicicletas.countBy({ gestorId: gestorB })).toBe(100);
      expect(await bicicletas.count()).toBe(200);
    });
  });

  describe('concurrencia', () => {
    it('no supera la capacidad con varias altas simultáneas', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 9);

      const resultados = await Promise.all(
        Array.from({ length: 5 }, (_, indice) =>
          alta(gestorId, estacionId, `CONCURRENTE-${indice}`),
        ),
      );

      const exitos = resultados.filter((r) => r.isRight());
      const errores = resultados.filter((r) => r.isLeft());

      expect(exitos).toHaveLength(1);
      expect(errores).toHaveLength(4);

      for (const error of errores) {
        expect(error.value).toBeInstanceOf(EstacionSinAnclajesLibresError);
      }

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(10);
      expect(estado.estancias).toHaveLength(10);
      expect(estado.puntos).toHaveLength(10);

      const identificadores = estado.puntos.map((punto) => punto.bicicletaId);

      expect(identificadores).not.toContain(null);
      expect(new Set(identificadores).size).toBe(10);

      expect(new Set(identificadores)).toEqual(
        new Set(estado.bicicletas.map((bicicleta) => bicicleta.id)),
      );
    });

    it('no supera el límite Básico con altas simultáneas en distintas estaciones', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO);

      const estacionA = await crearEstacion(gestorId);
      const estacionB = await crearEstacion(gestorId);

      await crearBicicletasAlquiladas(gestorId, estacionA, 99);

      const resultados = await Promise.all(
        Array.from({ length: 5 }, (_, indice) =>
          alta(gestorId, indice % 2 === 0 ? estacionA : estacionB, `CONCURRENTE-${indice}`),
        ),
      );

      const exitos = resultados.filter((r) => r.isRight());
      const errores = resultados.filter((r) => r.isLeft());

      expect(exitos).toHaveLength(1);
      expect(errores).toHaveLength(4);

      for (const error of errores) {
        expect(error.value).toBeInstanceOf(LimiteBicicletasSuperadoError);
      }

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(100);
      expect(estado.estancias).toHaveLength(100);

      expect(estado.puntos.filter((punto) => punto.bicicletaId !== null)).toHaveLength(1);
    });

    it('impide duplicar un código con altas simultáneas de distintos gestores', async () => {
      const gestorA = await crearGestor();
      const gestorB = await crearGestor();

      const estacionA = await crearEstacion(gestorA);
      const estacionB = await crearEstacion(gestorB);

      const resultados = await Promise.all([
        alta(gestorA, estacionA, 'MISMO-CODIGO'),
        alta(gestorB, estacionB, 'MISMO-CODIGO'),
      ]);

      const exitos = resultados.filter((r) => r.isRight());
      const errores = resultados.filter((r) => r.isLeft());

      expect(exitos).toHaveLength(1);
      expect(errores).toHaveLength(1);

      expect(errores[0].value).toBeInstanceOf(CodigoBicicletaDuplicadoError);

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(1);
      expect(estado.estancias).toHaveLength(1);

      const bicicleta = estado.bicicletas[0];

      const estacionGanadora = bicicleta.gestorId === gestorA ? estacionA : estacionB;

      expect(bicicleta.codigo).toBe('MISMO-CODIGO');

      expect(estado.estancias[0]).toMatchObject({
        bicicletaId: bicicleta.id,
        estacionId: estacionGanadora,
      });

      const ocupados = estado.puntos.filter((punto) => punto.bicicletaId !== null);

      expect(ocupados).toHaveLength(1);

      expect(ocupados[0]).toMatchObject({
        bicicletaId: bicicleta.id,
        estacionId: estacionGanadora,
      });
    });
  });

  describe('integridad transaccional', () => {
    it('revierte toda el alta si falla la actualización del anclaje', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const antes = await estadoPersistido();

      await dataSource.query(`
      ALTER TABLE puntos_anclaje
      ADD CONSTRAINT ccps_fallo_anclaje
      CHECK (bicicleta_id IS NULL) NOT VALID
    `);

      try {
        await expect(alta(gestorId, estacionId, 'BICI-ROLLBACK')).rejects.toMatchObject({
          driverError: {
            code: '23514',
            constraint: 'ccps_fallo_anclaje',
          },
        });

        expect(await estadoPersistido()).toEqual(antes);
      } finally {
        await dataSource.query(`
        ALTER TABLE puntos_anclaje
        DROP CONSTRAINT IF EXISTS ccps_fallo_anclaje
      `);
      }

      // Tras eliminar el fallo, el alta debe poder realizarse.
      const recuperacion = await alta(gestorId, estacionId, 'BICI-ROLLBACK');

      expect(recuperacion.isRight()).toBe(true);
    });
  });
});
