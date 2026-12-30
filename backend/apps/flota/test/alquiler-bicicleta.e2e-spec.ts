import { EventBus } from '@app/shared-kernel';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { DataSource } from 'typeorm';
import { EstadoBicicleta } from '../src/bicicletas/domain/enums/estado-bicicleta';
import { OperacionesConsumer } from '../src/bicicletas/infrastructure/in/consumers/operaciones.consumer';
import { BicicletaEntity } from '../src/bicicletas/infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from '../src/bicicletas/infrastructure/out/persistence/estancia-bicicleta.entity';
import { EstadoAnclaje } from '../src/estaciones/domain/enums/estado-anclaje';
import { EstadoEstacion } from '../src/estaciones/domain/enums/estado-estacion';
import { EstacionEntity } from '../src/estaciones/infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from '../src/estaciones/infrastructure/out/persistence/punto-anclaje.entity';
import { FlotaModule } from '../src/flota.module';
import { Reloj } from '../src/shared/application/ports/reloj.port';

const ALTA = new Date('2026-12-28T10:00:00.000Z');
const AHORA = new Date('2026-12-30T10:00:00.000Z');
const GESTOR_ID = '550e8400-e29b-41d4-a716-446655440000';
const ESTACION_ID = 'b3f1c1de-3c0a-4d8e-9a53-0d4a1c1f0a01';
const BICICLETA_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('Alquiler de bicicletas (integración)', () => {
  let modulo: TestingModule;
  let dataSource: DataSource;
  const publicar = jest.fn();

  const solicitar = (alquilerId: string, bicicletaId = BICICLETA_ID, gestorId = GESTOR_ID) =>
    modulo.get(OperacionesConsumer).recibir({
      event: 'operaciones.alquiler.solicitado',
      data: { agregadoId: alquilerId, gestorId, bicicletaId },
    });

  const buscarBicicleta = () =>
    dataSource.getRepository(BicicletaEntity).findOneByOrFail({ id: BICICLETA_ID });

  beforeAll(async () => {
    modulo = await Test.createTestingModule({ imports: [FlotaModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar })
      .overrideProvider(Reloj)
      .useValue({ ahora: () => AHORA })
      .compile();
    await modulo.init();
    dataSource = modulo.get(DataSource);
  });

  beforeEach(async () => {
    publicar.mockReset();
    await dataSource.query(
      'TRUNCATE TABLE estancias_bicicleta, puntos_anclaje, bicicletas, estaciones',
    );
    await dataSource.getRepository(EstacionEntity).insert({
      id: ESTACION_ID,
      gestorId: GESTOR_ID,
      direccion: 'Gran Vía 1, Murcia',
      lat: 37.9834,
      lon: -1.1299,
      estado: EstadoEstacion.OPERATIVA,
    });
    await dataSource.getRepository(BicicletaEntity).insert({
      id: BICICLETA_ID,
      gestorId: GESTOR_ID,
      codigo: 'BICI-001',
      modelo: 'Bicicleta urbana',
      estado: EstadoBicicleta.DISPONIBLE,
      fechaAlta: ALTA,
    });
    await dataSource.getRepository(EstanciaBicicletaEntity).insert({
      bicicletaId: BICICLETA_ID,
      estacionId: ESTACION_ID,
      fechaInicio: ALTA,
    });
    await dataSource.getRepository(PuntoAnclajeEntity).insert({
      id: randomUUID(),
      estacionId: ESTACION_ID,
      numero: 1,
      estado: EstadoAnclaje.HABILITADO,
      bicicletaId: BICICLETA_ID,
    });
  });

  afterAll(async () => {
    await modulo?.close();
  });

  it('alquila la bicicleta, termina su estancia y libera el anclaje', async () => {
    const alquilerId = randomUUID();

    await solicitar(alquilerId);

    expect(await buscarBicicleta()).toMatchObject({
      estado: EstadoBicicleta.ALQUILADA,
      alquilerId,
    });
    expect(await dataSource.getRepository(EstanciaBicicletaEntity).find()).toMatchObject([
      { estacionId: ESTACION_ID, fechaInicio: ALTA, fechaFin: AHORA },
    ]);
    expect(await dataSource.getRepository(PuntoAnclajeEntity).find()).toMatchObject([
      { numero: 1, bicicletaId: null },
    ]);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({ nombre: 'flota.bicicleta.alquilada', alquilerId }),
    ]);
  });

  it.each([
    ['no existe', randomUUID(), GESTOR_ID],
    ['es de otro gestor', BICICLETA_ID, randomUUID()],
  ])('deniega el alquiler si la bicicleta %s', async (_caso, bicicletaId, gestorId) => {
    const alquilerId = randomUUID();

    await solicitar(alquilerId, bicicletaId, gestorId);

    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'flota.alquiler.denegado',
        alquilerId,
        motivo: 'BICICLETA_NO_ENCONTRADA',
      }),
    ]);
    expect((await buscarBicicleta()).estado).toBe(EstadoBicicleta.DISPONIBLE);
  });

  it('no cambia una bicicleta que no está disponible', async () => {
    await dataSource
      .getRepository(BicicletaEntity)
      .update(BICICLETA_ID, { estado: EstadoBicicleta.AVERIADA });

    await solicitar(randomUUID());

    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({ motivo: 'BICICLETA_NO_DISPONIBLE' }),
    ]);
    expect((await buscarBicicleta()).estado).toBe(EstadoBicicleta.AVERIADA);
    expect(await dataSource.getRepository(PuntoAnclajeEntity).find()).toMatchObject([
      { bicicletaId: BICICLETA_ID },
    ]);
  });

  it('acepta solo una de dos solicitudes simultáneas', async () => {
    await Promise.all([solicitar(randomUUID()), solicitar(randomUUID())]);

    expect(publicar).toHaveBeenCalledTimes(2);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({ nombre: 'flota.bicicleta.alquilada' }),
    ]);
    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({ motivo: 'BICICLETA_NO_DISPONIBLE' }),
    ]);
  });

  it('no deniega un alquiler ya aceptado si se repite su solicitud', async () => {
    const alquilerId = randomUUID();

    await solicitar(alquilerId);
    await solicitar(alquilerId);

    expect(publicar).toHaveBeenCalledTimes(2);
    expect(publicar).toHaveBeenLastCalledWith([
      expect.objectContaining({ nombre: 'flota.bicicleta.alquilada', alquilerId }),
    ]);
  });
});
