import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { EstadoAlquiler } from '../src/alquileres/domain/enums/estado-alquiler';
import { MotivoRechazo } from '../src/alquileres/domain/enums/motivo-rechazo';
import { FlotaConsumer } from '../src/alquileres/infrastructure/in/consumers/flota.consumer';
import { UsuariosConsumer } from '../src/alquileres/infrastructure/in/consumers/usuarios.consumer';
import { AlquilerEntity } from '../src/alquileres/infrastructure/out/persistence/alquiler.entity';
import { CuentaUsuarioEntity } from '../src/alquileres/infrastructure/out/persistence/cuenta-usuario.entity';
import { LimitesUsoEntity } from '../src/alquileres/infrastructure/out/persistence/limites-uso.entity';
import { OperacionesModule } from '../src/operaciones.module';
import { Reloj } from '../src/shared/application/ports/reloj.port';
import { BusEnMemoria } from './bus-en-memoria';

/** Martes 29 a las 11:00 en España. */
const AHORA = new Date('2026-12-29T10:00:00.000Z');
const USUARIO_ID = 'b3f1c1de-3c0a-4d8e-9a53-0d4a1c1f0a01';
const GESTOR_ID = '550e8400-e29b-41d4-a716-446655440000';
const BICICLETA_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

/** Se ejecuta contra la base indicada por DB_HOST y DB_NAME. El bus es un doble en memoria. */
describe('/alquileres (e2e)', () => {
  let app: INestApplication<App>;
  let alquileres: Repository<AlquilerEntity>;
  let jwt: JwtService;
  let bus: BusEnMemoria;

  const tokenDe = (rol = 'CLIENTE', gestorId: string | undefined = GESTOR_ID): string =>
    jwt.sign({ sub: USUARIO_ID, rol, gestorId });

  const solicitar = (token = tokenDe(), body: object = { bicicletaId: BICICLETA_ID }) =>
    request(app.getHttpServer())
      .post('/alquileres')
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  const consultar = (id: string, usuarioId = USUARIO_ID) =>
    request(app.getHttpServer())
      .get(`/alquileres/${id}`)
      .set(
        'Authorization',
        `Bearer ${jwt.sign({ sub: usuarioId, rol: 'CLIENTE', gestorId: GESTOR_ID })}`,
      );

  const solicitarYObtenerId = async (): Promise<string> => {
    const respuesta = await solicitar().expect(202);
    return (respuesta.body as { id: string }).id;
  };

  const guardarAlquiler = async (datos: Partial<AlquilerEntity>): Promise<void> => {
    await alquileres.insert({
      id: randomUUID(),
      usuarioId: USUARIO_ID,
      gestorId: GESTOR_ID,
      bicicletaId: randomUUID(),
      estado: EstadoAlquiler.FINALIZADO,
      ...datos,
    });
  };

  beforeAll(async () => {
    bus = new BusEnMemoria();
    const modulo = await Test.createTestingModule({ imports: [OperacionesModule] })
      .overrideProvider(EventBus)
      .useValue(bus)
      .overrideProvider(Reloj)
      .useValue({ ahora: () => AHORA })
      .compile();
    app = modulo.createNestApplication();
    await app.init();
    alquileres = app.get(DataSource).getRepository(AlquilerEntity);
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: 3600 } });
  });

  beforeEach(async () => {
    bus.publicados = [];
    await app.get(DataSource).query('TRUNCATE TABLE alquileres, cuentas_usuario, limites_uso');
    await app
      .get(DataSource)
      .getRepository(LimitesUsoEntity)
      .insert({ gestorId: GESTOR_ID, limiteDiarioMin: 60, limiteSemanalMin: 180 });
  });

  afterAll(async () => {
    await app?.close();
  });

  it('aplica los límites recibidos al activarse el gestor', async () => {
    const gestorId = randomUUID();
    const token = tokenDe('CLIENTE', gestorId);
    await solicitar(token).expect(409);

    await app.get(UsuariosConsumer).recibir({
      event: 'usuarios.gestor.activado',
      data: { agregadoId: gestorId, politicaUso: { limiteDiarioMin: 60, limiteSemanalMin: 180 } },
    });

    await solicitar(token).expect(202);
  });

  it('guarda la solicitud y pide la bicicleta a flota', async () => {
    const respuesta = await solicitar().expect(202);

    const { id } = respuesta.body as { id: string };
    expect(respuesta.body).toEqual({
      id,
      bicicletaId: BICICLETA_ID,
      estado: 'SOLICITADO',
      fechaInicio: null,
      motivoRechazo: null,
    });
    expect(bus.publicados).toEqual([
      {
        nombre: 'operaciones.alquiler.solicitado',
        agregadoId: id,
        ocurridoEn: AHORA,
        gestorId: GESTOR_ID,
        bicicletaId: BICICLETA_ID,
      },
    ]);
  });

  it('activa el alquiler con su fecha de inicio cuando flota entrega la bicicleta', async () => {
    const id = await solicitarYObtenerId();

    await app.get(FlotaConsumer).recibir({
      event: 'flota.bicicleta.alquilada',
      data: {
        alquilerId: id,
        ocurridoEn: '2026-12-29T10:00:02.000Z',
      },
    });

    const respuesta = await consultar(id).expect(200);
    expect(respuesta.body).toMatchObject({
      estado: 'ACTIVO',
      fechaInicio: '2026-12-29T10:00:02.000Z',
    });
  });

  it('no cambia la fecha de inicio si el evento de flota llega repetido', async () => {
    const id = await solicitarYObtenerId();
    await app.get(FlotaConsumer).recibir({
      event: 'flota.bicicleta.alquilada',
      data: { alquilerId: id, ocurridoEn: AHORA.toISOString() },
    });

    await app.get(FlotaConsumer).recibir({
      event: 'flota.bicicleta.alquilada',
      data: {
        alquilerId: id,
        ocurridoEn: '2026-12-29T11:00:00.000Z',
      },
    });

    const respuesta = await consultar(id).expect(200);
    expect(respuesta.body).toMatchObject({ estado: 'ACTIVO', fechaInicio: AHORA.toISOString() });
  });

  it.each([MotivoRechazo.BICICLETA_NO_ENCONTRADA, MotivoRechazo.BICICLETA_NO_DISPONIBLE])(
    'rechaza el alquiler por %s y permite volver a intentarlo',
    async (motivo) => {
      const id = await solicitarYObtenerId();

      await app
        .get(FlotaConsumer)
        .recibir({ event: 'flota.alquiler.denegado', data: { alquilerId: id, motivo } });

      const respuesta = await consultar(id).expect(200);
      expect(respuesta.body).toMatchObject({
        estado: 'RECHAZADO',
        fechaInicio: null,
        motivoRechazo: motivo,
      });
      await solicitar().expect(202);
    },
  );

  it('responde 409 y conserva el alquiler activo que ya tenía', async () => {
    await guardarAlquiler({ estado: EstadoAlquiler.ACTIVO, fechaInicio: AHORA });
    const previos = await alquileres.find();

    await solicitar().expect(409);

    expect(await alquileres.find()).toEqual(previos);
    expect(bus.publicados).toEqual([]);
  });

  it('solo acepta una de dos peticiones simultáneas del mismo usuario', async () => {
    const respuestas = await Promise.all([solicitar(), solicitar()]);

    expect(respuestas.filter((respuesta) => respuesta.status === 202)).toHaveLength(1);
    expect(await alquileres.count()).toBe(1);
  });

  it('responde 403 a un usuario bloqueado sin crear el alquiler', async () => {
    await app
      .get(DataSource)
      .getRepository(CuentaUsuarioEntity)
      .insert({ usuarioId: USUARIO_ID, bloqueado: true });

    await solicitar().expect(403);

    expect(await alquileres.count()).toBe(0);
  });

  describe('límites de uso', () => {
    it('responde 409 si ha agotado el límite diario', async () => {
      await guardarAlquiler({
        fechaInicio: new Date('2026-12-29T08:00:00Z'),
        fechaFin: new Date('2026-12-29T09:00:00Z'),
      });

      const respuesta = await solicitar().expect(409);

      expect(respuesta.body).toMatchObject({
        message: 'El usuario ha superado su límite de uso diario',
      });
      expect(await alquileres.count()).toBe(1);
    });

    it('responde 409 si ha agotado el límite semanal en días anteriores', async () => {
      await guardarAlquiler({
        fechaInicio: new Date('2026-12-28T08:00:00Z'),
        fechaFin: new Date('2026-12-28T11:00:00Z'),
      });

      const respuesta = await solicitar().expect(409);

      expect(respuesta.body).toMatchObject({
        message: 'El usuario ha superado su límite de uso semanal',
      });
      expect(await alquileres.count()).toBe(1);
    });

    // Supuesto de SCRUM-24: el día y la semana son naturales, en hora española.
    it('de un alquiler que cruza la medianoche solo cuenta los minutos de hoy', async () => {
      await guardarAlquiler({
        fechaInicio: new Date('2026-12-28T22:00:00Z'),
        fechaFin: new Date('2026-12-28T23:59:00Z'),
      });

      await solicitar().expect(202);
    });

    it('no cuenta los alquileres de la semana anterior', async () => {
      await guardarAlquiler({
        fechaInicio: new Date('2026-12-27T08:00:00Z'),
        fechaFin: new Date('2026-12-27T20:00:00Z'),
      });

      await solicitar().expect(202);
    });
  });

  it('responde 404 al consultar el alquiler de otro usuario', async () => {
    const id = await solicitarYObtenerId();

    await consultar(id, randomUUID()).expect(404);
  });

  it('responde 409 si el gestor no tiene límites configurados', async () => {
    await solicitar(tokenDe('CLIENTE', randomUUID())).expect(409);
  });

  it('responde 400 si el identificador de la bicicleta no es válido', async () => {
    await solicitar(tokenDe(), { bicicletaId: 'BICI-001' }).expect(400);
  });

  it('responde 401 sin token', async () => {
    await request(app.getHttpServer())
      .post('/alquileres')
      .send({ bicicletaId: BICICLETA_ID })
      .expect(401);

    expect(await alquileres.count()).toBe(0);
  });

  it('responde 403 a quien no es cliente', async () => {
    await solicitar(tokenDe('GESTOR')).expect(403);
  });

  it('responde 403 si el token no lleva un gestor válido', async () => {
    await solicitar(tokenDe('CLIENTE', 'gestor-1')).expect(403);
  });
});
