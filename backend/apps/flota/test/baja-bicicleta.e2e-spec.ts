import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';

import { FlotaModule } from '../src/flota.module';
import { BajaBicicletaUseCase } from '../src/bicicletas/application/use-cases/baja-bicicleta.use-case';
import { RegistrarBicicletaUseCase } from '../src/bicicletas/application/use-cases/registrar-bicicleta.use-case';
import { BicicletaNoEncontradaError } from '../src/bicicletas/domain/errors/bicicleta.errors';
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

const FECHA_ALTA = new Date('2026-12-28T10:00:00Z');
const FECHA_BAJA = new Date('2026-12-31T10:00:00Z');
const MOTIVO = 'Cuadro dañado';

describe('SCRUM-16: baja de bicicletas (integración de Flota)', () => {
  let modulo: TestingModule;
  let dataSource: DataSource;
  let registrarBicicleta: RegistrarBicicletaUseCase;
  let bajaBicicleta: BajaBicicletaUseCase;

  let ahora: Date;
  let gestorId: string;
  let estacionId: string;
  let bicicletaId: string;

  const crearGestor = async (): Promise<string> => {
    const id = randomUUID();

    await dataSource.getRepository(GestorFlotaEntity).insert({
      id,
      plan: PlanSuscripcion.BASICO,
      activo: true,
    });

    return id;
  };

  const crearEstacion = async (gestorId: string): Promise<string> => {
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
      Array.from({ length: 10 }, (_, indice) => ({
        id: randomUUID(),
        estacionId: id,
        numero: indice + 1,
        estado: EstadoAnclaje.HABILITADO,
        bicicletaId: null,
      })),
    );

    return id;
  };

  const crearBicicleta = async (gestorId: string, estacionId: string): Promise<string> => {
    const resultado = await registrarBicicleta.ejecutar({
      gestorId,
      estacionId,
      codigo: 'BICI-001',
      modelo: 'Bicicleta urbana',
    });

    if (resultado.isLeft()) {
      throw resultado.value;
    }

    return resultado.value.id;
  };

  const baja = (gestor: string, bicicleta: string, motivo = MOTIVO) =>
    bajaBicicleta.ejecutar({
      gestorId: gestor,
      bicicletaId: bicicleta,
      motivo,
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

    ahora = FECHA_ALTA;

    modulo = await Test.createTestingModule({
      imports: [FlotaModule],
    })
      .overrideProvider(Reloj)
      .useValue({ ahora: () => ahora })
      .compile();

    await modulo.init();

    dataSource = modulo.get(DataSource);
    registrarBicicleta = modulo.get(RegistrarBicicletaUseCase);
    bajaBicicleta = modulo.get(BajaBicicletaUseCase);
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

    ahora = FECHA_ALTA;

    gestorId = await crearGestor();
    estacionId = await crearEstacion(gestorId);
    bicicletaId = await crearBicicleta(gestorId, estacionId);

    ahora = FECHA_BAJA;
  });

  afterAll(async () => {
    await modulo?.close();
  });

  it('persiste la baja, conserva el historial y libera el anclaje', async () => {
    const resultado = await baja(gestorId, bicicletaId);

    expect(resultado.isRight()).toBe(true);

    if (resultado.isLeft()) {
      throw resultado.value;
    }

    expect(resultado.value).toEqual({
      id: bicicletaId,
      estado: EstadoBicicleta.BAJA,
      fechaBaja: FECHA_BAJA,
      motivoBaja: MOTIVO,
    });

    const estado = await estadoPersistido();

    expect(estado.bicicletas).toHaveLength(1);
    expect(estado.bicicletas[0]).toMatchObject({
      id: bicicletaId,
      gestorId,
      codigo: 'BICI-001',
      modelo: 'Bicicleta urbana',
      fechaAlta: FECHA_ALTA,
      estado: EstadoBicicleta.BAJA,
      fechaBaja: FECHA_BAJA,
      motivoBaja: MOTIVO,
    });

    expect(estado.estancias).toHaveLength(1);
    expect(estado.estancias[0]).toMatchObject({
      bicicletaId,
      estacionId,
      fechaInicio: FECHA_ALTA,
      fechaFin: FECHA_BAJA,
    });

    expect(estado.puntos).toHaveLength(10);
    expect(estado.puntos.every((punto) => punto.bicicletaId === null)).toBe(true);
  });

  it.each(['', '   ', 'A'.repeat(256)])('rechaza un motivo inválido: %p', async (motivo) => {
    const antes = await estadoPersistido();

    const resultado = await baja(gestorId, bicicletaId, motivo);

    expect(resultado.isLeft()).toBe(true);
    expect(await estadoPersistido()).toEqual(antes);
  });

  it('rechaza la baja de una bicicleta inexistente', async () => {
    const antes = await estadoPersistido();

    const resultado = await baja(gestorId, randomUUID());

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(BicicletaNoEncontradaError);
    expect(await estadoPersistido()).toEqual(antes);
  });

  it('impide dar de baja una bicicleta de otro gestor', async () => {
    const otroGestor = await crearGestor();
    const antes = await estadoPersistido();

    const resultado = await baja(otroGestor, bicicletaId);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(BicicletaNoEncontradaError);
    expect(await estadoPersistido()).toEqual(antes);
  });

  it('rechaza una segunda baja y conserva todos los datos originales', async () => {
    const primera = await baja(gestorId, bicicletaId);

    expect(primera.isRight()).toBe(true);

    const antes = await estadoPersistido();

    ahora = new Date('2027-01-01T10:00:00Z');

    const segunda = await baja(gestorId, bicicletaId, 'Otro motivo');

    expect(segunda.isLeft()).toBe(true);
    expect(await estadoPersistido()).toEqual(antes);
  });

  it('revierte todos los cambios si falla la liberación del anclaje', async () => {
    const antes = await estadoPersistido();

    // Introduce un fallo de persistencia controlado únicamente en la BD de pruebas.
    await dataSource.query(`
      ALTER TABLE puntos_anclaje
      ADD CONSTRAINT ccps_baja_fallo_anclaje
      CHECK (bicicleta_id IS NOT NULL) NOT VALID
    `);

    try {
      await expect(baja(gestorId, bicicletaId)).rejects.toThrow();

      expect(await estadoPersistido()).toEqual(antes);
    } finally {
      await dataSource.query(`
        ALTER TABLE puntos_anclaje
        DROP CONSTRAINT IF EXISTS ccps_baja_fallo_anclaje
      `);
    }
  });
});
