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
  cif: `P${randomInt(1000000, 10000000)}D`,
  tipo: 'AYUNTAMIENTO',
  politicaUso: { limiteDiarioMin: 60, limiteSemanalMin: 180, maxReservaMin: 30 },
};

describe('SCRUM-21: dar de baja un gestor (aceptación a través del API Gateway)', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let autorizacion: string;

  const urlOriginal = process.env.USUARIOS_BASE_URL;

  const darDeBaja = (gestorId: string) =>
    request(gateway.getHttpServer())
      .patch('/gestores/baja')
      .set('Authorization', autorizacion)
      .send({ gestorId });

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

    const token = new JwtService({ secret: process.env.JWT_SECRET }).sign(
      { sub: randomUUID(), rol: 'ADMIN' },
      { expiresIn: 3600 },
    );
    autorizacion = `Bearer ${token}`;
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

  it('un gestor dado de baja aparece de baja al consultarlo', async () => {
    const creado = await request(gateway.getHttpServer())
      .post('/gestores')
      .set('Authorization', autorizacion)
      .send(GESTOR)
      .expect(201);
    const { id } = creado.body as { id: string };

    const baja = await darDeBaja(id).expect(200);
    expect(baja.body).toMatchObject({ id, estado: 'BAJA' });

    const consulta = await request(gateway.getHttpServer())
      .get(`/gestores/${id}`)
      .set('Authorization', autorizacion)
      .expect(200);
    expect(consulta.body).toMatchObject({ id, estado: 'BAJA' });
  });

  it('devuelve un error si el gestor no existe o no hay autorización', async () => {
    await darDeBaja(randomUUID()).expect(404);
    await request(gateway.getHttpServer()).patch('/gestores/baja').expect(401);
  });
});
