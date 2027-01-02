import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { EstadoEstacion } from '../src/estaciones/domain/enums/estado-estacion';
import { EstacionEntity } from '../src/estaciones/infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from '../src/estaciones/infrastructure/out/persistence/punto-anclaje.entity';
import { FlotaModule } from '../src/flota.module';
import { SincronizarGestorUseCase } from '../src/gestores/application/use-cases/sincronizar-gestor.use-case';
import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';

const ESTACION = { direccion: 'Gran Vía 1, Murcia', lat: 37.9834, lon: -1.1299, capacidad: 10 };

/**
 * Se ejecuta contra la base indicada por DB_HOST y DB_NAME, y necesita JWT_SECRET.
 * Se vacían las tablas de flota antes de cada test.
 */
describe('/estaciones (e2e)', () => {
  let app: INestApplication<App>;
  let estaciones: Repository<EstacionEntity>;
  let puntos: Repository<PuntoAnclajeEntity>;
  let jwt: JwtService;

  const crearGestor = async (
    plan: PlanSuscripcion = PlanSuscripcion.BASICO,
    activo = true,
  ): Promise<string> => {
    const gestorId = randomUUID();
    await app.get(SincronizarGestorUseCase).ejecutar({ gestorId, plan, activo });
    return gestorId;
  };

  /** Guarda estaciones directamente en la base de datos, sin pasar por la API. */
  const crearEstaciones = (
    gestorId: string,
    cantidad: number,
    estado: EstadoEstacion = EstadoEstacion.OPERATIVA,
  ) =>
    estaciones.insert(
      Array.from({ length: cantidad }, () => ({
        id: randomUUID(),
        gestorId,
        direccion: 'Estación previa',
        lat: 0,
        lon: 0,
        estado,
      })),
    );

  const tokenDe = (gestorId?: string, rol = 'GESTOR'): string =>
    jwt.sign({ sub: randomUUID(), rol, gestorId });

  const registrar = (token?: string, body: object = ESTACION) => {
    const peticion = request(app.getHttpServer()).post('/estaciones').send(body);
    return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
  };

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [FlotaModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    app = modulo.createNestApplication();
    await app.init();
    estaciones = app.get(DataSource).getRepository(EstacionEntity);
    puntos = app.get(DataSource).getRepository(PuntoAnclajeEntity);
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: 3600 } });
  });

  beforeEach(async () => {
    await app.get(DataSource).query(`
      TRUNCATE TABLE
        estancias_bicicleta,
        puntos_anclaje,
        bicicletas,
        estaciones,
        gestores_flota
    `);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('alta válida', () => {
    it('201: registra la estación operativa y vinculada al gestor del token', async () => {
      const gestorId = await crearGestor();

      const respuesta = await registrar(tokenDe(gestorId)).expect(201);

      const { id } = respuesta.body as { id: string };
      expect(respuesta.body).toEqual({ ...ESTACION, id, gestorId, estado: 'OPERATIVA' });
      expect(await estaciones.findOneByOrFail({ id })).toEqual({
        id,
        gestorId,
        direccion: ESTACION.direccion,
        lat: ESTACION.lat,
        lon: ESTACION.lon,
        estado: 'OPERATIVA',
      });
    });

    it('guarda los diez puntos de anclaje habilitados y sin bicicleta', async () => {
      const respuesta = await registrar(tokenDe(await crearGestor())).expect(201);

      const { id } = respuesta.body as { id: string };
      const filas = await puntos.find({ where: { estacionId: id }, order: { numero: 'ASC' } });
      expect(filas.map((fila) => fila.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(filas.every((fila) => fila.estado === 'HABILITADO' && fila.bicicletaId === null)).toBe(
        true,
      );
    });
  });

  describe('límites del plan Básico', () => {
    it('201: permite la décima estación', async () => {
      const gestorId = await crearGestor();
      await crearEstaciones(gestorId, 9);

      await registrar(tokenDe(gestorId)).expect(201);

      expect(await estaciones.countBy({ gestorId })).toBe(10);
    });

    it('409: rechaza la undécima sin crearla', async () => {
      const gestorId = await crearGestor();
      await crearEstaciones(gestorId, 10);

      await registrar(tokenDe(gestorId)).expect(409);

      expect(await estaciones.countBy({ gestorId })).toBe(10);
      expect(await puntos.count()).toBe(0);
    });

    it('400: rechaza una estación que no tenga diez puntos de anclaje', async () => {
      const gestorId = await crearGestor();

      await registrar(tokenDe(gestorId), { ...ESTACION, capacidad: 11 }).expect(400);

      expect(await estaciones.count()).toBe(0);
    });

    it('no cuenta las estaciones de baja ni las de otros gestores', async () => {
      const gestorId = await crearGestor();
      await crearEstaciones(gestorId, 9);
      await crearEstaciones(gestorId, 1, EstadoEstacion.BAJA);
      await crearEstaciones(await crearGestor(), 10);

      await registrar(tokenDe(gestorId)).expect(201);
    });

    it('no supera el límite con varias altas a la vez', async () => {
      const gestorId = await crearGestor();
      await crearEstaciones(gestorId, 9);
      const token = tokenDe(gestorId);
      // Deja abiertas las conexiones, si no la primera alta acaba antes de que empiecen las demás.
      await Promise.all(Array.from({ length: 5 }, () => app.get(DataSource).query('SELECT 1')));

      const respuestas = await Promise.all(Array.from({ length: 5 }, () => registrar(token)));

      expect(respuestas.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409]);
      expect(await estaciones.countBy({ gestorId })).toBe(10);
    });
  });

  it('plan Premium: 201 con más de diez estaciones y otra capacidad', async () => {
    const gestorId = await crearGestor(PlanSuscripcion.PREMIUM);
    await crearEstaciones(gestorId, 10);

    await registrar(tokenDe(gestorId), { ...ESTACION, capacidad: 25 }).expect(201);

    expect(await estaciones.countBy({ gestorId })).toBe(11);
    expect(await puntos.count()).toBe(25);
  });

  describe('datos no válidos', () => {
    it.each([
      ['sin dirección', { direccion: undefined }],
      ['con la dirección vacía', { direccion: '   ' }],
      ['con una dirección de más de 255 caracteres', { direccion: 'a'.repeat(256) }],
      ['con caracteres de control en la dirección', { direccion: 'Gran Vía\u0000' }],
      ['sin latitud', { lat: undefined }],
      ['sin longitud', { lon: undefined }],
      ['con la latitud como texto', { lat: '37.9834' }],
      ['sin capacidad', { capacidad: undefined }],
      ['con capacidad cero', { capacidad: 0 }],
      ['con capacidad por encima de 1000', { capacidad: 1001 }],
      ['con un gestorId en el cuerpo', { gestorId: randomUUID() }],
    ])('400: rechaza una petición %s', async (_caso, cambios) => {
      const gestorId = await crearGestor(PlanSuscripcion.PREMIUM);

      await registrar(tokenDe(gestorId), { ...ESTACION, ...cambios }).expect(400);

      expect(await estaciones.count()).toBe(0);
    });
  });

  describe('acceso no autorizado', () => {
    afterEach(async () => {
      expect(await estaciones.count()).toBe(0);
    });

    it('401: sin token', async () => {
      await registrar().expect(401);
    });

    it('401: con un token caducado o firmado con otro secreto', async () => {
      const gestorId = await crearGestor();
      const datos = { sub: randomUUID(), rol: 'GESTOR', gestorId };

      await registrar(jwt.sign(datos, { expiresIn: -10 })).expect(401);
      await registrar(jwt.sign(datos, { secret: 'otro-secreto' })).expect(401);
    });

    it('403: con el token de un administrador', async () => {
      await registrar(tokenDe(await crearGestor(), 'ADMIN')).expect(403);
    });

    it('403: con un token sin gestor asociado', async () => {
      await registrar(tokenDe()).expect(403);
    });

    it('404: con un gestor que flota no conoce', async () => {
      await registrar(tokenDe(randomUUID())).expect(404);
    });

    it('409: con un gestor inactivo', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO, false);

      await registrar(tokenDe(gestorId)).expect(409);
    });
  });

  it('aplica el plan nuevo cuando se vuelve a sincronizar el gestor', async () => {
    const gestorId = await crearGestor();
    const grande = { ...ESTACION, capacidad: 25 };
    await registrar(tokenDe(gestorId), grande).expect(400);

    await app
      .get(SincronizarGestorUseCase)
      .ejecutar({ gestorId, plan: PlanSuscripcion.PREMIUM, activo: true });

    await registrar(tokenDe(gestorId), grande).expect(201);
  });
});
