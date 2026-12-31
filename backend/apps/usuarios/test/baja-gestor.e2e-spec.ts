import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { Gestor } from '../src/gestores/domain/aggregates/gestor';
import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';
import { GestorRepository } from '../src/gestores/domain/repositories/gestor.repository';
import { PoliticaUso } from '../src/gestores/domain/value-objects/politica-uso';
import { UsuariosModule } from '../src/usuarios.module';

/**
 * Se ejecuta contra la base indicada por DB_HOST y DB_NAME, y necesita JWT_SECRET.
 * Se vacían las tablas antes de cada test.
 */
describe('PATCH /gestores/baja (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: GestorRepository;
  let gestorId: string;

  const tokenDe = (rol: string, gestorId?: string) =>
    new JwtService({ secret: process.env.JWT_SECRET }).sign(
      { sub: randomUUID(), rol, gestorId },
      { expiresIn: 3600 },
    );

  const darDeBaja = (body: object, rol = 'ADMIN') =>
    request(app.getHttpServer())
      .patch('/gestores/baja')
      .set('Authorization', `Bearer ${tokenDe(rol)}`)
      .send(body);

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    app = modulo.createNestApplication();
    await app.init();
    gestores = app.get(GestorRepository);
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE TABLE codigos_activacion, gestores, suscripciones');

    const gestor = Gestor.registrar({
      id: randomUUID(),
      nombre: 'Murcia',
      cif: 'P3003000A',
      tipo: TipoGestor.AYUNTAMIENTO,
      politicaUso: PoliticaUso.crear({
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
      }),
    });
    gestor.activar(PlanSuscripcion.BASICO, randomUUID(), new Date());
    await gestores.guardar(gestor);
    gestorId = gestor.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('200: guarda la baja y cancela la suscripción', async () => {
    const respuesta = await darDeBaja({ gestorId }).expect(200);

    expect(respuesta.body).toMatchObject({ id: gestorId, nombre: 'Murcia', estado: 'BAJA' });

    const guardado = await gestores.buscarPorId(gestorId);
    expect(guardado?.estado).toBe('BAJA');
    expect(guardado?.fechaBaja).toBeInstanceOf(Date);
    expect(guardado?.suscripcion?.estado).toBe('CANCELADA');
    expect(guardado?.suscripcion?.vigencia.fin).toEqual(guardado?.fechaBaja);
  });

  it('un gestor dado de baja ya no puede consultar sus códigos de activación', async () => {
    const consultarCodigos = () =>
      request(app.getHttpServer())
        .get('/codigos-activacion')
        .set('Authorization', `Bearer ${tokenDe('GESTOR', gestorId)}`);
    await consultarCodigos().expect(200);

    await darDeBaja({ gestorId }).expect(200);

    await consultarCodigos().expect(409);
  });

  it('404: un gestor que no existe', async () => {
    await darDeBaja({ gestorId: randomUUID() }).expect(404);
  });

  it('409: si ya estaba dado de baja', async () => {
    await darDeBaja({ gestorId }).expect(200);
    await darDeBaja({ gestorId }).expect(409);
  });

  it('400: con un identificador que no es un UUID', async () => {
    await darDeBaja({ gestorId: 'no-es-un-uuid' }).expect(400);
  });

  it('401 y 403: deniega la baja sin token o sin ser administrador', async () => {
    await request(app.getHttpServer()).patch('/gestores/baja').send({ gestorId }).expect(401);
    await darDeBaja({ gestorId }, 'GESTOR').expect(403);
  });
});
