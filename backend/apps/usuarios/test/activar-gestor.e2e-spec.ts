import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { GestorEntity } from '../src/gestores/infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from '../src/gestores/infrastructure/out/persistence/suscripcion.entity';
import { UsuariosModule } from '../src/usuarios.module';

import { EstadoGestor } from '../src/gestores/domain/enums/estado-gestor';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';

/**
 * Se ejecuta contra la base indicada por DB_HOST y DB_NAME, y necesita JWT_SECRET.
 * Se vacían las tablas antes de cada test.
 */
describe('Activar gestor (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: Repository<GestorEntity>;
  let suscripciones: Repository<SuscripcionEntity>;
  let token: string;

  let pendiente: GestorEntity;
  const publicar = jest.fn();

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [UsuariosModule],
    })
      .overrideProvider(EventBus)
      .useValue({ publicar })
      .compile();

    app = modulo.createNestApplication();
    await app.init();

    const dataSource = modulo.get(DataSource);

    gestores = dataSource.getRepository(GestorEntity);
    suscripciones = dataSource.getRepository(SuscripcionEntity);

    const jwtService = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    });

    token = await jwtService.signAsync({
      sub: 'administrador-test',
      rol: 'ADMIN',
    });
  });

  beforeEach(async () => {
    publicar.mockReset();
    pendiente = await gestores.save(
      gestores.create({
        id: randomUUID(),
        nombre: 'Ayuntamiento de prueba',
        cif: `P${randomInt(10000000).toString().padStart(7, '0')}A`,
        tipo: TipoGestor.AYUNTAMIENTO,
        estado: EstadoGestor.PENDIENTE,
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
        suscripcion: null,
      }),
    );
  });

  const recargar = () =>
    gestores.findOneOrFail({
      where: { id: pendiente.id },
      relations: { suscripcion: true },
    });

  const activar = (plan: string | undefined, gestorId = pendiente.id) =>
    request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({ gestorId, plan });

  afterEach(async () => {
    const gestor = await recargar();
    await gestores.delete(gestor.id);
    if (gestor.suscripcion) {
      await suscripciones.delete(gestor.suscripcion.id);
    }
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(['BASICO', 'PREMIUM'])('activa al mismo gestor con plan %s', async (plan) => {
    const respuesta = await activar(plan).expect(200);
    expect(respuesta.body).toMatchObject({ id: pendiente.id, estado: 'ACTIVO', plan });
    expect(await recargar()).toMatchObject({
      ...pendiente,
      estado: 'ACTIVO',
      suscripcion: { plan, estado: 'ACTIVA', fin: null },
    });
  });

  it('publica la activación con los límites de uso', async () => {
    await activar('BASICO').expect(200);

    expect(publicar).toHaveBeenCalledWith([
      expect.objectContaining({
        nombre: 'usuarios.gestor.activado',
        agregadoId: pendiente.id,
        politicaUso: { limiteDiarioMin: 60, limiteSemanalMin: 180, maxReservaMin: 30 },
      }),
    ]);
  });

  it.each([undefined, 'GOLD'])('mantiene el gestor pendiente si el plan es %s', async (plan) => {
    await activar(plan).expect(400);
    expect(await recargar()).toMatchObject(pendiente);
  });

  it('no registra un gestor al recibir un identificador desconocido', async () => {
    const id = randomUUID();
    await activar('BASICO', id).expect(404);
    expect(await gestores.findOneBy({ id })).toBeNull();
  });

  it('solo permite una activación simultánea y conserva el plan aceptado', async () => {
    const antes = await suscripciones.count();
    const respuestas = await Promise.all([activar('BASICO'), activar('PREMIUM')]);
    expect(respuestas.map((r) => r.status).sort()).toEqual([200, 409]);
    const plan = respuestas[0].status === 200 ? 'BASICO' : 'PREMIUM';
    expect((await recargar()).suscripcion?.plan).toBe(plan);
    expect(await suscripciones.count()).toBe(antes + 1);
  });
});
