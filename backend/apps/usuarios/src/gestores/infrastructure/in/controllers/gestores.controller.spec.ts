import { EventBus, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { TipoGestor } from '../../../domain/enums/tipo-gestor';
import { Gestor } from '../../../domain/aggregates/gestor';
import { PoliticaUso } from '../../../domain/value-objects/politica-uso';
import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { Reloj } from '../../../../shared/application/ports/reloj.port';
import { JwtAuthGuard, RolesGuard } from '@app/auth';
import { ActivarGestorUseCase } from '../../../application/use-cases/activar-gestor.use-case';
import { BajaGestorUseCase } from '../../../application/use-cases/baja-gestor.use-case';
import { GestorRepository } from '../../../domain/repositories/gestor.repository';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';
import { GestoresController } from './gestores.controller';

const solicitud = {
  gestorId: '550e8400-e29b-41d4-a716-446655440000',
  plan: PlanSuscripcion.BASICO,
};

const pendiente = () =>
  Gestor.registrar({
    id: solicitud.gestorId,
    nombre: 'Ayuntamiento de Murcia',
    cif: 'P3003000A',
    tipo: TipoGestor.AYUNTAMIENTO,
    politicaUso: PoliticaUso.crear({
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    }),
  });

describe('GestoresController', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let token: string;

  let guardarActivacion: jest.MockedFunction<GestorRepository['guardarActivacion']>;
  let buscarPorId: jest.MockedFunction<GestorRepository['buscarPorId']>;

  beforeEach(async () => {
    guardarActivacion = jest.fn().mockResolvedValue(right(undefined));
    buscarPorId = jest.fn().mockResolvedValue(pendiente());

    const modulo = await Test.createTestingModule({
      imports: [
        JwtModule.register({
          secret: 'secreto-exclusivo-para-pruebas',
          signOptions: { expiresIn: 3600 },
        }),
      ],
      controllers: [GestoresController],
      providers: [
        ActivarGestorUseCase,
        BajaGestorUseCase,
        JwtAuthGuard,
        RolesGuard,
        { provide: Reloj, useValue: { ahora: () => new Date() } },
        { provide: EventBus, useValue: { publicar: jest.fn() } },
        {
          provide: GestorRepository,
          useValue: {
            guardarActivacion,
            buscarPorId,
            buscarPorCif: jest.fn(),
            guardar: jest.fn(),
          },
        },
      ],
    }).compile();

    app = modulo.createNestApplication();
    await app.init();

    jwtService = modulo.get(JwtService);

    token = await jwtService.signAsync({
      sub: 'administrador-test',
      rol: 'ADMIN',
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it('activa un gestor con plan Básico y devuelve 200', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(200);

    expect(guardarActivacion).toHaveBeenCalledTimes(1);

    const gestor = guardarActivacion.mock.calls[0][0];

    expect(gestor.suscripcion?.plan).toBe(PlanSuscripcion.BASICO);
    expect(gestor.limites()).toEqual({
      maxEstaciones: 10,
      maxBicicletas: 100,
      anclajesPorEstacion: 10,
    });
  });

  it('activa un gestor con plan Premium y devuelve 200', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...solicitud, plan: 'PREMIUM' })
      .expect(200);

    const gestor = guardarActivacion.mock.calls[0][0];

    expect(gestor.suscripcion?.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(gestor.limites()).toBeNull();
  });

  it.each([undefined, null, '', 'GOLD'])('rechaza un plan inválido: %s', async (plan) => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...solicitud, plan })
      .expect(400);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza una solicitud sin token', async () => {
    await request(app.getHttpServer()).post('/gestores/activar').send(solicitud).expect(401);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza un token inválido', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', 'Bearer token-invalido')
      .send(solicitud)
      .expect(401);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza un token caducado', async () => {
    const tokenCaducado = await jwtService.signAsync(
      { sub: 'administrador-test', rol: 'ADMIN' },
      { expiresIn: -1 },
    );

    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${tokenCaducado}`)
      .send(solicitud)
      .expect(401);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('rechaza un usuario sin permisos de administrador', async () => {
    const tokenGestor = await jwtService.signAsync({
      sub: 'gestor-test',
      rol: 'GESTOR',
    });

    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${tokenGestor}`)
      .send(solicitud)
      .expect(403);

    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('devuelve 404 para un gestor inexistente', async () => {
    buscarPorId.mockResolvedValue(null);
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(404);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('devuelve 409 si ya se activó', async () => {
    const gestor = pendiente();
    expect(gestor.activar(PlanSuscripcion.BASICO, 'sus-1', new Date()).isRight()).toBe(true);
    buscarPorId.mockResolvedValue(gestor);
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(409);
    expect(guardarActivacion).not.toHaveBeenCalled();
  });

  it('devuelve 409 si el repositorio rechaza una activación concurrente', async () => {
    guardarActivacion.mockResolvedValue(
      left(new TransicionInvalidaError('Gestor', 'no pendiente', 'activar')),
    );
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(409);
  });

  it.each([
    { plan: 'BASICO' },
    { ...solicitud, gestorId: 'abc' },
    { ...solicitud, nombre: 'Otro' },
  ])('rechaza datos de activación incorrectos %j', async (datos) => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(datos)
      .expect(400);
    expect(buscarPorId).not.toHaveBeenCalled();
  });
});
