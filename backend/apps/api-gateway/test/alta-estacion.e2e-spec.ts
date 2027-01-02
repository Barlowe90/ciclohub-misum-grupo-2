import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { EstacionEntity } from '../../flota/src/estaciones/infrastructure/out/persistence/estacion.entity';
import { FlotaModule } from '../../flota/src/flota.module';
import { PlanSuscripcion } from '../../flota/src/gestores/domain/enums/plan-suscripcion';
import { GestorFlotaEntity } from '../../flota/src/gestores/infrastructure/out/persistence/gestor-flota.entity';

describe('SCRUM-14: alta de estaciones (aceptación a través del API Gateway)', () => {
  let flota: INestApplication<App>;
  let gateway: INestApplication<App>;
  let estaciones: Repository<EstacionEntity>;
  let gestores: Repository<GestorFlotaEntity>;
  let token: string;

  const urlOriginal = process.env.FLOTA_BASE_URL;
  const gestorId = randomUUID();

  const conPlan = (plan: PlanSuscripcion) => gestores.save({ id: gestorId, plan, activo: true });

  const alta = (capacidad = 10) =>
    request(gateway.getHttpServer())
      .post('/estaciones')
      .set('Authorization', `Bearer ${token}`)
      .send({ direccion: 'Gran Vía 1, Murcia', lat: 37.9834, lon: -1.1299, capacidad });

  const altas = async (cantidad: number) => {
    for (let i = 0; i < cantidad; i++) {
      await alta().expect(201);
    }
  };

  beforeAll(async () => {
    const moduloFlota = await Test.createTestingModule({ imports: [FlotaModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    flota = moduloFlota.createNestApplication();
    await flota.listen(0, '127.0.0.1');

    process.env.FLOTA_BASE_URL = await flota.getUrl();
    const moduloGateway = await Test.createTestingModule({ imports: [AppModule] }).compile();
    gateway = moduloGateway.createNestApplication();
    await gateway.init();

    const dataSource = flota.get(DataSource);
    estaciones = dataSource.getRepository(EstacionEntity);
    gestores = dataSource.getRepository(GestorFlotaEntity);

    // Aún no existe login de gestores. Se firma un token de prueba con ese rol.
    token = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    }).sign({ sub: randomUUID(), rol: 'GESTOR', gestorId });
  });

  afterEach(async () => {
    await estaciones.delete({ gestorId });
    await gestores.delete({ id: gestorId });
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.FLOTA_BASE_URL;
    } else {
      process.env.FLOTA_BASE_URL = urlOriginal;
    }
    await gateway?.close();
    await flota?.close();
  });

  it('alta válida: confirma la estación vinculada al gestor', async () => {
    await conPlan(PlanSuscripcion.BASICO);

    const respuesta = await alta().expect(201);

    expect(respuesta.body).toMatchObject({ gestorId, capacidad: 10, estado: 'OPERATIVA' });
    expect(await estaciones.countBy({ gestorId })).toBe(1);
  });

  it('plan Básico: acepta la décima estación y rechaza la undécima', async () => {
    await conPlan(PlanSuscripcion.BASICO);
    await altas(9);

    await alta().expect(201);
    await alta().expect(409);

    expect(await estaciones.countBy({ gestorId })).toBe(10);
  });

  it('plan Básico: rechaza una capacidad distinta de diez puntos de anclaje', async () => {
    await conPlan(PlanSuscripcion.BASICO);

    await alta(15).expect(400);

    expect(await estaciones.countBy({ gestorId })).toBe(0);
  });

  it('plan Premium: permite más de diez estaciones', async () => {
    await conPlan(PlanSuscripcion.PREMIUM);
    await altas(10);

    await alta(25).expect(201);

    expect(await estaciones.countBy({ gestorId })).toBe(11);
  });

  it('datos o permisos no válidos: rechaza el alta sin guardar la estación', async () => {
    await conPlan(PlanSuscripcion.PREMIUM);

    await alta(0).expect(400);
    await request(gateway.getHttpServer()).post('/estaciones').send({}).expect(401);

    expect(await estaciones.countBy({ gestorId })).toBe(0);
  });
});
