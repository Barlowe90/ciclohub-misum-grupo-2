import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { GestorEntity } from '../../usuarios/src/gestores/infrastructure/out/persistence/gestor.entity';
import { UsuariosModule } from '../../usuarios/src/usuarios.module';

const GESTOR = {
  nombre: 'Gestor de aceptación',
  cif: `P${randomInt(1000000, 10000000)}C`,
  tipo: 'AYUNTAMIENTO',
  politicaUso: { limiteDiarioMin: 60, limiteSemanalMin: 180, maxReservaMin: 30 },
};

describe('SCRUM-27: consultar gestores (aceptación a través del API Gateway)', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let token: string;

  const urlOriginal = process.env.USUARIOS_BASE_URL;

  const consultar = (ruta: string) =>
    request(gateway.getHttpServer()).get(ruta).set('Authorization', `Bearer ${token}`);

  const enviar = (ruta: string, body: object) =>
    request(gateway.getHttpServer()).post(ruta).set('Authorization', `Bearer ${token}`).send(body);

  beforeAll(async () => {
    const moduloUsuarios = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    usuarios = moduloUsuarios.createNestApplication();
    await usuarios.listen(0, '127.0.0.1');

    process.env.USUARIOS_BASE_URL = await usuarios.getUrl();
    const moduloGateway = await Test.createTestingModule({ imports: [AppModule] }).compile();
    gateway = moduloGateway.createNestApplication();
    await gateway.init();

    token = new JwtService({ secret: process.env.JWT_SECRET }).sign(
      { sub: randomUUID(), rol: 'ADMIN' },
      { expiresIn: 3600 },
    );
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.USUARIOS_BASE_URL;
    } else {
      process.env.USUARIOS_BASE_URL = urlOriginal;
    }
    await usuarios?.get(DataSource).getRepository(GestorEntity).delete({ cif: GESTOR.cif });
    await gateway?.close();
    await usuarios?.close();
  });

  it('un gestor creado y activado aparece en el listado y en su detalle', async () => {
    const creado = await enviar('/gestores', GESTOR).expect(201);
    const { id } = creado.body as { id: string };
    await enviar('/gestores/activar', { gestorId: id, plan: 'BASICO' }).expect(200);
    const esperado = { ...GESTOR, id, estado: 'ACTIVO', plan: 'BASICO' };

    const listado = await consultar('/gestores').expect(200);

    expect(listado.body).toContainEqual(esperado);
    await consultar(`/gestores/${id}`).expect(200, esperado);
  });

  it('devuelve un error si el gestor no existe o no hay autorización', async () => {
    await consultar(`/gestores/${randomUUID()}`).expect(404);
    await request(gateway.getHttpServer()).get('/gestores').expect(401);
  });
});
