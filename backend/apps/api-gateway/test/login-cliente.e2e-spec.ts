import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { ClienteEntity } from '../../usuarios/src/clientes/infrastructure/out/persistence/cliente.entity';
import { EstadoCodigo } from '../../usuarios/src/codigos-activacion/domain/enums/estado-codigo';
import { CodigoActivacionEntity } from '../../usuarios/src/codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { EstadoUsuario } from '../../usuarios/src/shared/domain/enums/estado-usuario';
import { UsuariosModule } from '../../usuarios/src/usuarios.module';

describe('SCRUM-23: login de clientes a través del API Gateway', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let clientes: Repository<ClienteEntity>;
  let codigos: Repository<CodigoActivacionEntity>;

  const urlOriginal = process.env.USUARIOS_BASE_URL;
  const gestorId = randomUUID();
  const codigo = 'ABCDEFGHJKMN';
  const email = 'aceptacion@example.com';
  const password = 'contrasena-segura';

  const login = (body: object) =>
    request(gateway.getHttpServer()).post('/clientes/login').send(body);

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

    const dataSource = usuarios.get(DataSource);
    clientes = dataSource.getRepository(ClienteEntity);
    codigos = dataSource.getRepository(CodigoActivacionEntity);
  });

  // Cada test parte de un cliente registrado con un código de activación.
  beforeEach(async () => {
    await codigos.save({
      id: randomUUID(),
      gestorId,
      email,
      codigoHash: createHash('sha256').update(codigo).digest('hex'),
      validoDesde: new Date(Date.now() - 60000),
      validoHasta: new Date(Date.now() + 60000),
      estado: EstadoCodigo.EMITIDO,
      usadoPor: null,
    });

    await request(gateway.getHttpServer())
      .post('/clientes/registro')
      .send({
        codigo,
        nombre: 'Ana',
        apellidos: 'García López',
        email,
        password,
        telefono: '+34600111222',
        fechaNacimiento: '2000-05-01',
      })
      .expect(201);
  });

  afterEach(async () => {
    await clientes.delete({ gestorId });
    await codigos.delete({ gestorId });
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.USUARIOS_BASE_URL;
    } else {
      process.env.USUARIOS_BASE_URL = urlOriginal;
    }
    await gateway.close();
    await usuarios.close();
  });

  it('autenticación válida: devuelve un token', async () => {
    const respuesta = await login({ email, password }).expect(200);

    expect(respuesta.body).toEqual({ accessToken: expect.any(String) as string });
  });

  it('credenciales incorrectas: rechaza sin decir qué dato falla', async () => {
    const passwordMala = await login({ email, password: 'otra-contrasena' }).expect(401);
    const emailMalo = await login({ email: 'nadie@example.com', password }).expect(401);

    expect(passwordMala.body).toMatchObject({ message: 'Credenciales inválidas' });
    expect(emailMalo.body).toEqual(passwordMala.body);
  });

  it.each([
    ['el email', { password }],
    ['la contraseña', { email }],
  ])('campos obligatorios ausentes: rechaza si falta %s', async (_campo, body) => {
    await login(body).expect(400);
  });

  it('cuenta dada de baja: rechaza sin decir que está de baja', async () => {
    await clientes.update({ gestorId }, { estado: EstadoUsuario.BAJA, fechaBaja: new Date() });

    const respuesta = await login({ email, password }).expect(401);

    expect(respuesta.body).toMatchObject({ message: 'Credenciales inválidas' });
  });

  it('recursos restringidos: un cliente no puede crear gestores', async () => {
    const respuesta = await login({ email, password }).expect(200);
    const { accessToken } = respuesta.body as { accessToken: string };

    await request(gateway.getHttpServer())
      .post('/gestores')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({})
      .expect(403);
  });
});
