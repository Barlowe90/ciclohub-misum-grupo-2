import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { UsuariosModule } from '../../usuarios/src/usuarios.module';
import { ClienteEntity } from '../../usuarios/src/clientes/infrastructure/out/persistence/cliente.entity';
import { GestorEntity } from '../../usuarios/src/gestores/infrastructure/out/persistence/gestor.entity';
import { EstadoGestor } from '../../usuarios/src/gestores/domain/enums/estado-gestor';
import { TipoGestor } from '../../usuarios/src/gestores/domain/enums/tipo-gestor';
import { EstadoUsuario } from '../../usuarios/src/shared/domain/enums/estado-usuario';
import { ScryptPasswordHasher } from '../../usuarios/src/shared/infrastructure/security/scrypt-password-hasher';

describe('SCRUM-19: baja de clientes a través del API Gateway', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let clientes: Repository<ClienteEntity>;
  let gestores: Repository<GestorEntity>;

  let tokenGestor: string;
  let tokenOtroGestor: string;
  let clienteId: string;
  let email: string;
  let passwordHash: string;

  const gestorId = randomUUID();
  const otroGestorId = randomUUID();
  const password = 'pw-de-prueba-my-segura';
  const urlOriginal = process.env.USUARIOS_BASE_URL;

  const crearGestor = async (id: string) => {
    await gestores.save({
      id,
      nombre: 'Gestor de pruebas',
      cif: `P${randomInt(10000000).toString().padStart(7, '0')}A`,
      tipo: TipoGestor.AYUNTAMIENTO,
      estado: EstadoGestor.ACTIVO,
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
      suscripcion: null,
    });
  };

  beforeAll(async () => {
    if (!process.env.DB_NAME || !process.env.JWT_SECRET) {
      throw new Error('Configura la base de datos y el JWT de pruebas');
    }

    const moduloUsuarios = await Test.createTestingModule({
      imports: [UsuariosModule],
    })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();

    usuarios = moduloUsuarios.createNestApplication();
    await usuarios.listen(0, '127.0.0.1');

    process.env.USUARIOS_BASE_URL = await usuarios.getUrl();

    const moduloGateway = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    gateway = moduloGateway.createNestApplication();
    await gateway.init();

    const dataSource = usuarios.get(DataSource);

    clientes = dataSource.getRepository(ClienteEntity);
    gestores = dataSource.getRepository(GestorEntity);

    await crearGestor(gestorId);
    await crearGestor(otroGestorId);

    passwordHash = await new ScryptPasswordHasher().hashear(password);

    const jwt = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    });

    tokenGestor = await jwt.signAsync({
      sub: gestorId,
      rol: 'GESTOR',
      gestorId,
    });

    tokenOtroGestor = await jwt.signAsync({
      sub: otroGestorId,
      rol: 'GESTOR',
      gestorId: otroGestorId,
    });
  }, 30000);

  beforeEach(async () => {
    clienteId = randomUUID();
    email = `cliente-${randomUUID()}@example.com`;

    await clientes.save({
      id: clienteId,
      gestorId,
      email,
      passwordHash,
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
    if (clientes && clienteId) {
      await clientes.delete(clienteId);
    }
  });

  afterAll(async () => {
    try {
      if (gestores) {
        await gestores.delete([gestorId, otroGestorId]);
      }
    } finally {
      if (urlOriginal === undefined) {
        delete process.env.USUARIOS_BASE_URL;
      } else {
        process.env.USUARIOS_BASE_URL = urlOriginal;
      }

      try {
        await gateway?.close();
      } finally {
        await usuarios?.close();
      }
    }
  });

  const baja = (clienteEmail: string, token = tokenGestor) =>
    request(gateway.getHttpServer())
      .patch('/clientes/baja')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteEmail });

  const login = () =>
    request(gateway.getHttpServer()).post('/clientes/login').send({ email, password });

  const recargarCliente = () => clientes.findOneByOrFail({ id: clienteId });

  it('200: da de baja al cliente y conserva sus datos en PostgreSQL', async () => {
    const antes = await recargarCliente();
    const inicio = Date.now();

    const respuesta = await baja(email).expect(200);

    const fin = Date.now();
    const despues = await recargarCliente();

    expect(respuesta.body).toMatchObject({
      clienteEmail: email,
      mensaje: expect.stringMatching(/baja/i) as unknown,
    });

    expect(despues).toEqual({
      ...antes,
      estado: EstadoUsuario.BAJA,
      fechaBaja: expect.any(Date) as unknown,
    });

    expect(despues.fechaBaja?.getTime()).toBeGreaterThanOrEqual(inicio);
    expect(despues.fechaBaja?.getTime()).toBeLessThanOrEqual(fin);
  });

  it('404: rechaza la baja de un cliente inexistente', async () => {
    const antes = await recargarCliente();

    await baja(`inexistente-${randomUUID()}@example.com`).expect(404);

    expect(await recargarCliente()).toEqual(antes);
  });

  it('404: impide dar de baja a un cliente de otro gestor', async () => {
    const antes = await recargarCliente();

    await baja(email, tokenOtroGestor).expect(404);

    expect(await recargarCliente()).toEqual(antes);
  });

  it('409: rechaza una segunda baja sin modificar la fecha original', async () => {
    await baja(email).expect(200);

    const primeraBaja = await recargarCliente();

    await baja(email).expect(409);

    expect(await recargarCliente()).toEqual(primeraBaja);
  });

  it('401: impide iniciar sesión después de dar de baja al cliente', async () => {
    // Antes de la baja, las credenciales funcionan.
    await login().expect(200);

    // El gestor da de baja al cliente.
    await baja(email).expect(200);

    // Las mismas credenciales ya no permiten iniciar sesión.
    const respuesta = await login().expect(401);

    expect(respuesta.body).toMatchObject({
      message: 'Credenciales inválidas',
    });
  });
});
