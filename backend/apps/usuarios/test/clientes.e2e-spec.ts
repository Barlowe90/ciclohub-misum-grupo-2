import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In, Repository } from 'typeorm';
import { ClienteEntity } from '../src/clientes/infrastructure/out/persistence/cliente.entity';
import { CodigoActivacionEntity } from '../src/codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { EstadoCodigo } from '../src/codigos-activacion/domain/enums/estado-codigo';
import { GestorEntity } from '../src/gestores/infrastructure/out/persistence/gestor.entity';
import { EstadoGestor } from '../src/gestores/domain/enums/estado-gestor';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';
import { EstadoUsuario } from '../src/shared/domain/enums/estado-usuario';
import { UsuariosModule } from '../src/usuarios.module';

describe('POST /clientes/registro (e2e)', () => {
  let app: INestApplication<App>;
  let clientes: Repository<ClienteEntity>;
  let codigos: Repository<CodigoActivacionEntity>;
  let gestores: Repository<GestorEntity>;
  let gestorId: string;
  const otroGestorId = randomUUID();

  const datosCliente = {
    nombre: 'Ana',
    apellidos: 'García López',
    email: 'ana@example.com',
    password: 'contrasena-segura',
    telefono: '+34600111222',
    fechaNacimiento: '2000-05-01',
    idioma: 'ES',
  };

  const crearCodigo = async (caducado = false, gestor = gestorId) => {
    const id = randomUUID();
    const codigo = randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();

    const ahora = Date.now();

    await codigos.save({
      id,
      gestorId: gestor,
      email: datosCliente.email,
      codigoHash: createHash('sha256').update(codigo).digest('hex'),
      validoDesde: new Date(ahora - 86400000),
      validoHasta: new Date(ahora + (caducado ? -60000 : 86400000)),
      estado: EstadoCodigo.EMITIDO,
      usadoPor: null,
    });

    return { id, codigo };
  };

  beforeAll(async () => {
    if (process.env.DB_NAME !== 'ciclohub') {
      throw new Error('Estas pruebas requieren la base ciclohub');
    }

    const modulo = await Test.createTestingModule({
      imports: [UsuariosModule],
    })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();

    app = modulo.createNestApplication();
    await app.init();

    const dataSource = app.get(DataSource);

    clientes = dataSource.getRepository(ClienteEntity);
    codigos = dataSource.getRepository(CodigoActivacionEntity);
    gestores = dataSource.getRepository(GestorEntity);
  });

  beforeEach(async () => {
    gestorId = randomUUID();

    await gestores.save({
      id: gestorId,
      nombre: 'Gestor de pruebas',
      cif: 'P3001600B',
      tipo: TipoGestor.AYUNTAMIENTO,
      estado: EstadoGestor.ACTIVO,
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    });
  });

  afterEach(async () => {
    if (!gestorId) {
      return;
    }

    await clientes.delete({ gestorId: In([gestorId, otroGestorId]) });
    await codigos.delete({ gestorId: In([gestorId, otroGestorId]) });
    await gestores.delete({ id: gestorId });
  });

  afterAll(async () => {
    await app?.close();
  });

  it('201: registra un cliente y consume el código de activación', async () => {
    const { id, codigo } = await crearCodigo();

    const respuesta = await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, codigo })
      .expect(201);

    const body = respuesta.body as {
      id: string;
      gestorId: string;
      email: string;
    };

    expect(body.gestorId).toBe(gestorId);
    expect(body.email).toBe(datosCliente.email);

    const cliente = await clientes.findOneByOrFail({ id: body.id });

    expect(cliente.estado).toBe(EstadoUsuario.ACTIVO);
    expect(cliente.gestorId).toBe(gestorId);
    expect(cliente.nombre).toBe(datosCliente.nombre);
    expect(cliente.email).toBe(datosCliente.email);
    expect(cliente.passwordHash).not.toContain(datosCliente.password);

    const codigoGuardado = await codigos.findOneByOrFail({ id });

    expect(codigoGuardado.estado).toBe(EstadoCodigo.USADO);
    expect(codigoGuardado.usadoPor).toBe(cliente.id);
  });

  it('400: rechaza un código inexistente', async () => {
    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, codigo: 'CODIGOINVALIDO' })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(0);
  });

  it('400: impide reutilizar un código de activación', async () => {
    const { codigo } = await crearCodigo();

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, codigo })
      .expect(201);

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({
        ...datosCliente,
        email: 'pedro@example.com',
        codigo,
      })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(1);
  });

  it('400: rechaza un código caducado', async () => {
    const { codigo } = await crearCodigo(true);

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, codigo })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(0);
  });

  it('409: rechaza un email ya registrado con otro gestor sin consumir el segundo código', async () => {
    const primero = await crearCodigo();
    const segundo = await crearCodigo(false, otroGestorId);

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({
        ...datosCliente,
        codigo: primero.codigo,
      })
      .expect(201);

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({
        ...datosCliente,
        codigo: segundo.codigo,
      })
      .expect(409);

    expect(await clientes.countBy({ email: datosCliente.email })).toBe(1);

    const codigoGuardado = await codigos.findOneByOrFail({
      id: segundo.id,
    });

    expect(codigoGuardado.estado).toBe(EstadoCodigo.EMITIDO);
    expect(codigoGuardado.usadoPor).toBeNull();
  });

  it('400: rechaza un teléfono inválido sin consumir el código', async () => {
    const { id, codigo } = await crearCodigo();

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({
        ...datosCliente,
        telefono: '123',
        codigo,
      })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(0);

    const codigoGuardado = await codigos.findOneByOrFail({ id });

    expect(codigoGuardado.estado).toBe(EstadoCodigo.EMITIDO);
    expect(codigoGuardado.usadoPor).toBeNull();
  });

  it.each([8, 100])('201: acepta una contraseña de %i caracteres', async (longitud) => {
    const { codigo } = await crearCodigo();

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, password: 'a'.repeat(longitud), codigo })
      .expect(201);
  });

  it.each([
    ['ausente', undefined],
    ['de 7 caracteres', 'a'.repeat(7)],
    ['de 101 caracteres', 'a'.repeat(101)],
  ])('400: rechaza una contraseña %s', async (_caso, password) => {
    const { codigo } = await crearCodigo();

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({ ...datosCliente, password, codigo })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(0);
  });

  it('400: rechaza un email con formato inválido', async () => {
    const { codigo } = await crearCodigo();

    await request(app.getHttpServer())
      .post('/clientes/registro')
      .send({
        ...datosCliente,
        email: 'email-invalido',
        codigo,
      })
      .expect(400);

    expect(await clientes.countBy({ gestorId })).toBe(0);
  });
});
