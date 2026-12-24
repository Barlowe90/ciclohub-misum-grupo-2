import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { ClienteEntity } from '../src/clientes/infrastructure/out/persistence/cliente.entity';
import { EstadoUsuario } from '../src/shared/domain/enums/estado-usuario';
import { ScryptPasswordHasher } from '../src/shared/infrastructure/security/scrypt-password-hasher';
import { UsuariosModule } from '../src/usuarios.module';

describe('POST /clientes/login (e2e)', () => {
  let app: INestApplication<App>;
  let clientes: Repository<ClienteEntity>;

  const id = randomUUID();
  const email = 'login@example.com';
  const password = 'contrasena-segura';

  const login = (body: object) => request(app.getHttpServer()).post('/clientes/login').send(body);

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] }).compile();
    app = modulo.createNestApplication();
    await app.init();
    clientes = app.get(DataSource).getRepository(ClienteEntity);
  });

  beforeEach(async () => {
    await clientes.save({
      id,
      gestorId: randomUUID(),
      email,
      passwordHash: await new ScryptPasswordHasher().hashear(password),
      nombre: 'Ana',
      apellidos: 'García López',
      telefono: '+34600111222',
      fechaNacimiento: '2000-05-01',
      idioma: 'ES',
      estado: EstadoUsuario.ACTIVO,
      fechaAlta: new Date(),
      fechaBaja: null,
    });
  });

  afterEach(async () => {
    await clientes.delete(id);
  });

  afterAll(async () => {
    await app.close();
  });

  it('200: devuelve un token con las credenciales correctas', async () => {
    const respuesta = await login({ email, password }).expect(200);

    expect(respuesta.body).toEqual({ accessToken: expect.any(String) as string });
  });

  it('401: responde lo mismo si falla la contraseña o el email', async () => {
    const passwordMala = await login({ email, password: 'otra-contrasena' }).expect(401);
    const emailMalo = await login({ email: 'nadie@example.com', password }).expect(401);

    expect(passwordMala.body).toEqual(emailMalo.body);
  });

  it('401: rechaza un cliente dado de baja', async () => {
    await clientes.update(id, { estado: EstadoUsuario.BAJA, fechaBaja: new Date() });

    await login({ email, password }).expect(401);
  });

  it.each([{ email }, { password }, {}])('400: rechaza si faltan campos (%j)', async (body) => {
    await login(body).expect(400);
  });

  it.each(['/gestores', '/codigos-activacion'])(
    '403: un cliente no puede usar POST %s',
    async (ruta) => {
      const respuesta = await login({ email, password }).expect(200);
      const { accessToken } = respuesta.body as { accessToken: string };

      await request(app.getHttpServer())
        .post(ruta)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(403);
    },
  );
});
