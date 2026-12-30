import { DomainEvent, EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { EstadoBicicleta } from '../../flota/src/bicicletas/domain/enums/estado-bicicleta';
import { OperacionesConsumer } from '../../flota/src/bicicletas/infrastructure/in/consumers/operaciones.consumer';
import { BicicletaEntity } from '../../flota/src/bicicletas/infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from '../../flota/src/bicicletas/infrastructure/out/persistence/estancia-bicicleta.entity';
import { EstadoEstacion } from '../../flota/src/estaciones/domain/enums/estado-estacion';
import { EstacionEntity } from '../../flota/src/estaciones/infrastructure/out/persistence/estacion.entity';
import { FlotaModule } from '../../flota/src/flota.module';
import { Reloj as RelojFlota } from '../../flota/src/shared/application/ports/reloj.port';
import { EstadoAlquiler } from '../../operaciones/src/alquileres/domain/enums/estado-alquiler';
import { FlotaConsumer } from '../../operaciones/src/alquileres/infrastructure/in/consumers/flota.consumer';
import { AlquilerEntity } from '../../operaciones/src/alquileres/infrastructure/out/persistence/alquiler.entity';
import { CuentaUsuarioEntity } from '../../operaciones/src/alquileres/infrastructure/out/persistence/cuenta-usuario.entity';
import { LimitesUsoEntity } from '../../operaciones/src/alquileres/infrastructure/out/persistence/limites-uso.entity';
import { OperacionesModule } from '../../operaciones/src/operaciones.module';
import { Reloj as RelojOperaciones } from '../../operaciones/src/shared/application/ports/reloj.port';
import { AppModule } from '../src/app.module';

/** Martes 29 a las 11:00 en España. */
const AHORA = new Date('2026-12-29T10:00:00.000Z');
const ALTA = new Date('2026-12-28T10:00:00.000Z');
const GESTOR_ID = '550e8400-e29b-41d4-a716-446655440000';
const ESTACION_ID = 'b3f1c1de-3c0a-4d8e-9a53-0d4a1c1f0a01';
const BICICLETA_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

/** Hace de Kafka: entrega cada evento, convertido a JSON, al consumidor del otro servicio. */
const busHacia = (recibir: (mensaje: never) => Promise<void>) => ({
  publicar: async (eventos: DomainEvent[]) => {
    for (const evento of eventos) {
      await recibir(JSON.parse(JSON.stringify({ event: evento.nombre, data: evento })) as never);
    }
  },
});

describe('SCRUM-24: alquilar bicicletas (aceptación a través del API Gateway)', () => {
  let flota: INestApplication<App>;
  let operaciones: INestApplication<App>;
  let gateway: INestApplication<App>;
  let bicicletas: Repository<BicicletaEntity>;
  let alquileres: Repository<AlquilerEntity>;
  let usuarioId: string;

  const urlOriginal = process.env.OPERACIONES_BASE_URL;

  const tokenDe = (sub: string, rol = 'CLIENTE') =>
    new JwtService({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: 3600 } }).sign({
      sub,
      rol,
      gestorId: GESTOR_ID,
    });

  const solicitar = (bicicletaId = BICICLETA_ID, token = tokenDe(usuarioId)) =>
    request(gateway.getHttpServer())
      .post('/alquileres')
      .set('Authorization', `Bearer ${token}`)
      .send({ bicicletaId });

  const consultar = (id: string, token = tokenDe(usuarioId)) =>
    request(gateway.getHttpServer())
      .get(`/alquileres/${id}`)
      .set('Authorization', `Bearer ${token}`);

  const idDe = (respuesta: request.Response) => (respuesta.body as { id: string }).id;

  const estadoBicicleta = async (id = BICICLETA_ID) =>
    (await bicicletas.findOneByOrFail({ id })).estado;

  const crearBicicleta = async (id: string, gestorId: string, estado: EstadoBicicleta) => {
    await bicicletas.insert({
      id,
      gestorId,
      codigo: `BICI-${id}`,
      modelo: 'Bicicleta urbana',
      estado,
      fechaAlta: ALTA,
    });
    await flota
      .get(DataSource)
      .getRepository(EstanciaBicicletaEntity)
      .insert({ bicicletaId: id, estacionId: ESTACION_ID, fechaInicio: ALTA });
  };

  beforeAll(async () => {
    const reloj = { ahora: () => AHORA };
    const moduloFlota = await Test.createTestingModule({ imports: [FlotaModule] })
      .overrideProvider(EventBus)
      .useValue(busHacia((mensaje) => operaciones.get(FlotaConsumer).recibir(mensaje)))
      .overrideProvider(RelojFlota)
      .useValue(reloj)
      .compile();
    flota = moduloFlota.createNestApplication();
    await flota.init();

    const moduloOperaciones = await Test.createTestingModule({ imports: [OperacionesModule] })
      .overrideProvider(EventBus)
      .useValue(busHacia((mensaje) => flota.get(OperacionesConsumer).recibir(mensaje)))
      .overrideProvider(RelojOperaciones)
      .useValue(reloj)
      .compile();
    operaciones = moduloOperaciones.createNestApplication();
    await operaciones.listen(0, '127.0.0.1');

    process.env.OPERACIONES_BASE_URL = await operaciones.getUrl();
    const moduloGateway = await Test.createTestingModule({ imports: [AppModule] }).compile();
    gateway = moduloGateway.createNestApplication();
    await gateway.init();

    bicicletas = flota.get(DataSource).getRepository(BicicletaEntity);
    alquileres = operaciones.get(DataSource).getRepository(AlquilerEntity);
  });

  beforeEach(async () => {
    usuarioId = randomUUID();
    await flota
      .get(DataSource)
      .query('TRUNCATE TABLE estancias_bicicleta, puntos_anclaje, bicicletas, estaciones');
    await operaciones
      .get(DataSource)
      .query('TRUNCATE TABLE alquileres, cuentas_usuario, limites_uso');

    await operaciones
      .get(DataSource)
      .getRepository(LimitesUsoEntity)
      .insert({ gestorId: GESTOR_ID, limiteDiarioMin: 60, limiteSemanalMin: 180 });
    await flota.get(DataSource).getRepository(EstacionEntity).insert({
      id: ESTACION_ID,
      gestorId: GESTOR_ID,
      direccion: 'Gran Vía 1, Murcia',
      lat: 37.9834,
      lon: -1.1299,
      estado: EstadoEstacion.OPERATIVA,
    });
    await crearBicicleta(BICICLETA_ID, GESTOR_ID, EstadoBicicleta.DISPONIBLE);
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.OPERACIONES_BASE_URL;
    } else {
      process.env.OPERACIONES_BASE_URL = urlOriginal;
    }
    await gateway?.close();
    await operaciones?.close();
    await flota?.close();
  });

  it('alquiler válido: registra el inicio y la bicicleta deja de estar disponible', async () => {
    const respuesta = await solicitar().expect(202);

    const alquiler = await consultar(idDe(respuesta)).expect(200);
    expect(alquiler.body).toMatchObject({
      bicicletaId: BICICLETA_ID,
      estado: 'ACTIVO',
      fechaInicio: AHORA.toISOString(),
    });
    expect(await estadoBicicleta()).toBe(EstadoBicicleta.ALQUILADA);
  });

  it('con un alquiler activo: rechaza el segundo y conserva el primero', async () => {
    const otraBicicleta = randomUUID();
    await crearBicicleta(otraBicicleta, GESTOR_ID, EstadoBicicleta.DISPONIBLE);
    const primero = await solicitar().expect(202);

    await solicitar(otraBicicleta).expect(409);

    expect(await alquileres.find()).toMatchObject([
      { id: idDe(primero), estado: EstadoAlquiler.ACTIVO },
    ]);
    expect(await estadoBicicleta(otraBicicleta)).toBe(EstadoBicicleta.DISPONIBLE);
  });

  it('usuario bloqueado: rechaza la solicitud sin crear el alquiler', async () => {
    await operaciones
      .get(DataSource)
      .getRepository(CuentaUsuarioEntity)
      .insert({ usuarioId, bloqueado: true });

    await solicitar().expect(403);

    expect(await alquileres.count()).toBe(0);
    expect(await estadoBicicleta()).toBe(EstadoBicicleta.DISPONIBLE);
  });

  it('límite de uso agotado: rechaza la solicitud sin crear el alquiler', async () => {
    await alquileres.insert({
      id: randomUUID(),
      usuarioId,
      gestorId: GESTOR_ID,
      bicicletaId: BICICLETA_ID,
      estado: EstadoAlquiler.FINALIZADO,
      fechaInicio: new Date('2026-12-29T08:00:00.000Z'),
      fechaFin: new Date('2026-12-29T09:00:00.000Z'),
    });

    await solicitar().expect(409);

    expect(await alquileres.count()).toBe(1);
    expect(await estadoBicicleta()).toBe(EstadoBicicleta.DISPONIBLE);
  });

  it('bicicleta inexistente: rechaza el alquiler', async () => {
    const respuesta = await solicitar(randomUUID()).expect(202);

    const alquiler = await consultar(idDe(respuesta)).expect(200);
    expect(alquiler.body).toMatchObject({
      estado: 'RECHAZADO',
      motivoRechazo: 'BICICLETA_NO_ENCONTRADA',
    });
  });

  it.each([
    ['de otro gestor', randomUUID(), EstadoBicicleta.DISPONIBLE, 'BICICLETA_NO_ENCONTRADA'],
    ['no disponible', GESTOR_ID, EstadoBicicleta.AVERIADA, 'BICICLETA_NO_DISPONIBLE'],
  ])(
    'bicicleta %s: rechaza el alquiler sin cambiar la bicicleta',
    async (_caso, gestorId, estado, motivoRechazo) => {
      const bicicletaId = randomUUID();
      await crearBicicleta(bicicletaId, gestorId, estado);

      const respuesta = await solicitar(bicicletaId).expect(202);

      const alquiler = await consultar(idDe(respuesta)).expect(200);
      expect(alquiler.body).toMatchObject({ estado: 'RECHAZADO', motivoRechazo });
      expect(await estadoBicicleta(bicicletaId)).toBe(estado);
    },
  );

  it('dos usuarios piden la misma bicicleta a la vez: solo uno la consigue', async () => {
    await Promise.all([
      solicitar(BICICLETA_ID, tokenDe(randomUUID())).expect(202),
      solicitar(BICICLETA_ID, tokenDe(randomUUID())).expect(202),
    ]);

    expect(await alquileres.countBy({ estado: EstadoAlquiler.ACTIVO })).toBe(1);
    expect(await alquileres.countBy({ estado: EstadoAlquiler.RECHAZADO })).toBe(1);
  });

  it('sin iniciar sesión: deniega el acceso', async () => {
    await request(gateway.getHttpServer())
      .post('/alquileres')
      .send({ bicicletaId: BICICLETA_ID })
      .expect(401);
    await request(gateway.getHttpServer()).get(`/alquileres/${randomUUID()}`).expect(401);

    expect(await alquileres.count()).toBe(0);
  });

  it('alquiler de otro usuario: no permite consultarlo', async () => {
    const respuesta = await solicitar().expect(202);

    await consultar(idDe(respuesta), tokenDe(randomUUID())).expect(404);
  });
});
