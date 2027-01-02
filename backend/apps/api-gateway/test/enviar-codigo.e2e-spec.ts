import { EventBus, left, right } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { ClienteEntity } from '../../usuarios/src/clientes/infrastructure/out/persistence/cliente.entity';
import {
  EnvioCodigo,
  NotificadorCodigo,
} from '../../usuarios/src/codigos-activacion/application/ports/notificador-codigo.port';
import { EnvioCodigoFallidoError } from '../../usuarios/src/codigos-activacion/domain/errors/codigo-activacion.errors';
import { CodigoActivacionEntity } from '../../usuarios/src/codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { EstadoGestor } from '../../usuarios/src/gestores/domain/enums/estado-gestor';
import { TipoGestor } from '../../usuarios/src/gestores/domain/enums/tipo-gestor';
import { GestorEntity } from '../../usuarios/src/gestores/infrastructure/out/persistence/gestor.entity';
import { UsuariosModule } from '../../usuarios/src/usuarios.module';

describe('SCRUM-18: enviar un código al usuario (aceptación a través del API Gateway)', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let clientes: Repository<ClienteEntity>;
  let codigos: Repository<CodigoActivacionEntity>;
  let gestores: Repository<GestorEntity>;
  let token: string;

  const urlOriginal = process.env.USUARIOS_BASE_URL;
  const gestorId = randomUUID();
  const email = 'invitada@example.com';
  /** Sustituye a Resend y permite leer el código que recibiría el usuario. */
  const enviar = jest.fn<ReturnType<NotificadorCodigo['enviar']>, [EnvioCodigo]>();

  const invitar = () =>
    request(gateway.getHttpServer())
      .post('/codigos-activacion')
      .set('Authorization', `Bearer ${token}`)
      .send({ email });

  const pendientes = () =>
    request(gateway.getHttpServer())
      .get('/codigos-activacion')
      .set('Authorization', `Bearer ${token}`);

  const registrarse = (codigo: string) =>
    request(gateway.getHttpServer()).post('/clientes/registro').send({
      codigo,
      nombre: 'Ana',
      apellidos: 'García López',
      email,
      password: 'contrasena-segura',
      telefono: '+34600111222',
      fechaNacimiento: '2000-05-01',
    });

  beforeAll(async () => {
    const moduloUsuarios = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .overrideProvider(NotificadorCodigo)
      .useValue({ enviar })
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
    gestores = dataSource.getRepository(GestorEntity);

    // Aún no existe login de gestores. Se firma un token de prueba con ese rol.
    token = await new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    }).signAsync({ sub: randomUUID(), rol: 'GESTOR', gestorId });
  });

  beforeEach(async () => {
    enviar.mockReset().mockResolvedValue(right(undefined));
    await gestores.save({
      id: gestorId,
      nombre: 'Gestor de aceptación',
      cif: 'P3009900C',
      tipo: TipoGestor.AYUNTAMIENTO,
      estado: EstadoGestor.ACTIVO,
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    });
  });

  afterEach(async () => {
    await clientes.delete({ gestorId });
    await codigos.delete({ gestorId });
    await gestores.delete({ id: gestorId });
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.USUARIOS_BASE_URL;
    } else {
      process.env.USUARIOS_BASE_URL = urlOriginal;
    }
    await gateway?.close();
    await usuarios?.close();
  });

  it('el usuario se registra con el código recibido y deja de estar pendiente', async () => {
    await invitar().expect(201);
    expect((await pendientes().expect(200)).body).toMatchObject([{ email }]);

    await registrarse(enviar.mock.calls[0][0].codigo).expect(201);

    await pendientes().expect(200).expect([]);
  });

  it('tras un reenvío solo sirve el último código', async () => {
    await invitar().expect(201);
    await invitar().expect(201);
    const [primero, segundo] = enviar.mock.calls.map(([envio]) => envio.codigo);

    await registrarse(primero).expect(400);
    await registrarse(segundo).expect(201);
  });

  it('si el correo falla, informa del error y no queda ningún código pendiente', async () => {
    enviar.mockResolvedValue(left(new EnvioCodigoFallidoError()));

    await invitar().expect(502);

    await pendientes().expect(200).expect([]);
  });
});
