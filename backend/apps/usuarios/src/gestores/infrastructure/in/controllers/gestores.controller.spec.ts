import { INestApplication } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { Reloj } from '../../../../shared/application/ports/reloj.port';
import { JwtAuthGuard } from '../../../../shared/infrastructure/auth/jwt-auth.guard';
import { RolesGuard } from '../../../../shared/infrastructure/auth/roles.guard';
import { ActivarGestorUseCase } from '../../../application/use-cases/activar-gestor.use-case';
import { GestorRepository } from '../../../domain/repositories/gestor.repository';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';
import { GestoresController } from './gestores.controller';

const solicitud = {
  nombre: 'Ayuntamiento de Murcia',
  cif: 'P3003000A',
  tipo: 'AYUNTAMIENTO',
  plan: 'BASICO',
  politicaUso: {
    limiteDiarioMin: 60,
    limiteSemanalMin: 180,
    maxReservaMin: 30,
  },
};

describe('GestoresController', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let token: string;

  let guardar: jest.MockedFunction<GestorRepository['guardar']>;
  let buscarPorCif: jest.MockedFunction<GestorRepository['buscarPorCif']>;

  beforeEach(async () => {
    guardar = jest.fn().mockResolvedValue(undefined);
    buscarPorCif = jest.fn().mockResolvedValue(null);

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
        JwtAuthGuard,
        RolesGuard,
        { provide: Reloj, useValue: { ahora: () => new Date() } },
        {
          provide: GestorRepository,
          useValue: {
            guardar,
            buscarPorCif,
            buscarPorId: jest.fn().mockResolvedValue(null),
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

  it('activa un gestor con plan Básico y devuelve 201', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(201);

    expect(guardar).toHaveBeenCalledTimes(1);

    const gestor = guardar.mock.calls[0][0];

    expect(gestor.suscripcion.plan).toBe(PlanSuscripcion.BASICO);
    expect(gestor.limites()).toEqual({
      maxEstaciones: 10,
      maxBicicletas: 100,
      anclajesPorEstacion: 10,
    });
  });

  it('activa un gestor con plan Premium y devuelve 201', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...solicitud, plan: 'PREMIUM' })
      .expect(201);

    const gestor = guardar.mock.calls[0][0];

    expect(gestor.suscripcion.plan).toBe(PlanSuscripcion.PREMIUM);
    expect(gestor.limites()).toBeNull();
  });

  it.each([undefined, null, '', 'GOLD'])('rechaza un plan inválido: %s', async (plan) => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...solicitud, plan })
      .expect(400);

    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza una solicitud sin token', async () => {
    await request(app.getHttpServer()).post('/gestores/activar').send(solicitud).expect(401);

    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza un token inválido', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', 'Bearer token-invalido')
      .send(solicitud)
      .expect(401);

    expect(guardar).not.toHaveBeenCalled();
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

    expect(guardar).not.toHaveBeenCalled();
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

    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza un gestor con CIF duplicado', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(201);

    const gestor = guardar.mock.calls[0][0];

    guardar.mockClear();
    buscarPorCif.mockResolvedValue(gestor);

    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(409);

    expect(guardar).not.toHaveBeenCalled();
  });
});
