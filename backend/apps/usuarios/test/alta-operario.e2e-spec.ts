import { EventBus } from '@app/shared-kernel';
import { Rol } from '@app/auth';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, In, Repository } from 'typeorm';
import { EstadoGestor } from '../src/gestores/domain/enums/estado-gestor';
import { EstadoSuscripcion } from '../src/gestores/domain/enums/estado-suscripcion';
import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';
import { GestorEntity } from '../src/gestores/infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from '../src/gestores/infrastructure/out/persistence/suscripcion.entity';
import { OperarioEntity } from '../src/operarios/infrastructure/out/persistence/operario.entity';
import { PasswordHasher } from '../src/shared/application/ports/password-hasher.port';
import { EstadoUsuario } from '../src/shared/domain/enums/estado-usuario';
import { UsuariosModule } from '../src/usuarios.module';

/**
 * Requiere la base PostgreSQL de pruebas y JWT_SECRET.
 * Cada prueba crea sus propios gestores y operarios; no se truncan tablas.
 */
describe('POST /operarios (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: Repository<GestorEntity>;
  let suscripciones: Repository<SuscripcionEntity>;
  let operarios: Repository<OperarioEntity>;
  let jwt: JwtService;
  let gestorId: string;
  let idsGestores: string[];
  let idsSuscripciones: string[];
  let datos: { nombre: string; email: string; password: string };

  // CIF de prueba con dígito de control válido y distinto para cada gestor.
  const generarCif = () => {
    const digitos = `30${randomInt(10000, 100000)}`;
    const suma = Array.from(digitos, Number).reduce((total, cifra, i) => {
      const valor = i % 2 === 0 ? cifra * 2 : cifra;
      return total + Math.floor(valor / 10) + (valor % 10);
    }, 0);
    const control = (10 - (suma % 10)) % 10;
    return `P${digitos}${'JABCDEFGHI'[control]}`;
  };

  const crearGestor = async (estado: EstadoGestor = EstadoGestor.ACTIVO): Promise<string> => {
    const id = randomUUID();
    const suscripcionId = randomUUID();
    const ahora = new Date();
    const baja = estado === EstadoGestor.BAJA;
    idsGestores.push(id);
    if (estado !== EstadoGestor.PENDIENTE) {
      idsSuscripciones.push(suscripcionId);
    }

    await gestores.save({
      id,
      nombre: 'Gestor de pruebas',
      cif: generarCif(),
      tipo: TipoGestor.AYUNTAMIENTO,
      estado,
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
      fechaBaja: baja ? ahora : null,
      suscripcion:
        estado === EstadoGestor.PENDIENTE
          ? null
          : {
              id: suscripcionId,
              plan: PlanSuscripcion.BASICO,
              inicio: ahora,
              fin: baja ? ahora : null,
              estado: baja ? EstadoSuscripcion.CANCELADA : EstadoSuscripcion.ACTIVA,
            },
    });
    return id;
  };

  const tokenDe = (rol: Rol, id?: string) =>
    jwt.sign({ sub: randomUUID(), rol, gestorId: id }, { expiresIn: 3600 });

  const alta = (body: object = datos, token: string | null = tokenDe(Rol.GESTOR, gestorId)) => {
    const peticion = request(app.getHttpServer()).post('/operarios').send(body);
    return token === null ? peticion : peticion.set('Authorization', `Bearer ${token}`);
  };

  const comprobarRechazo = async (respuesta: request.Response, status: number) => {
    const error = respuesta.body as { statusCode: number; message: unknown };
    expect(error.statusCode).toBe(status);
    expect(error.message).toBeDefined();
    expect(error.message).not.toBeNull();
    expect(await operarios.countBy({ gestorId: In(idsGestores) })).toBe(0);
    expect(await operarios.countBy({ email: datos.email })).toBe(0);
  };

  beforeAll(async () => {
    if (process.env.DB_NAME !== 'ciclohub' || !process.env.JWT_SECRET) {
      throw new Error('Estas pruebas requieren la base ciclohub de pruebas y JWT_SECRET');
    }

    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    app = modulo.createNestApplication();
    await app.init();

    const dataSource = app.get(DataSource);
    gestores = dataSource.getRepository(GestorEntity);
    suscripciones = dataSource.getRepository(SuscripcionEntity);
    operarios = dataSource.getRepository(OperarioEntity);
    jwt = new JwtService({ secret: process.env.JWT_SECRET });
  });

  beforeEach(async () => {
    idsGestores = [];
    idsSuscripciones = [];
    datos = {
      nombre: 'Luis Pérez Gil',
      email: `operario-${randomUUID()}@example.com`,
      password: 'contrasena-inicial',
    };
    gestorId = await crearGestor();
  });

  afterEach(async () => {
    if (idsGestores?.length) {
      await operarios.delete({ gestorId: In(idsGestores) });
      await gestores.delete({ id: In(idsGestores) });
    }
    if (idsSuscripciones?.length) {
      await suscripciones.delete({ id: In(idsSuscripciones) });
    }
  });

  afterAll(async () => {
    await app?.close();
  });

  it('201: registra un operario activo y asociado al gestor autenticado', async () => {
    const respuesta = await alta().expect(201);
    const body = respuesta.body as { id: string; fechaAlta: string };

    expect(respuesta.body).toMatchObject({
      gestorId,
      nombre: datos.nombre,
      email: datos.email,
      rol: Rol.OPERARIO,
      estado: EstadoUsuario.ACTIVO,
    });
    expect(typeof body.id).toBe('string');
    expect(typeof body.fechaAlta).toBe('string');
    expect(respuesta.body).not.toHaveProperty('password');
    expect(respuesta.body).not.toHaveProperty('passwordHash');

    const guardado = await operarios.findOneByOrFail({ id: body.id });
    expect(guardado).toMatchObject({
      gestorId,
      nombre: datos.nombre,
      email: datos.email,
      estado: EstadoUsuario.ACTIVO,
      fechaBaja: null,
    });
    expect(guardado.fechaAlta.toISOString()).toBe(body.fechaAlta);
    expect(guardado.passwordHash).not.toBe(datos.password);
    expect(await app.get(PasswordHasher).verificar(datos.password, guardado.passwordHash)).toBe(
      true,
    );
    expect(await operarios.countBy({ gestorId })).toBe(1);
  });

  it.each(['nombre', 'email', 'password'] as const)(
    '400: rechaza una solicitud sin %s',
    async (campo) => {
      const respuesta = await alta({ ...datos, [campo]: undefined }).expect(400);

      await comprobarRechazo(respuesta, 400);
    },
  );

  it.each(['', '   '])('400: rechaza un nombre vacío o en blanco (%j)', async (nombre) => {
    const respuesta = await alta({ ...datos, nombre }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });

  it('400: rechaza un nombre de 151 caracteres', async () => {
    const respuesta = await alta({ ...datos, nombre: 'a'.repeat(151) }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });

  it('400: rechaza un email con formato inválido', async () => {
    const respuesta = await alta({ ...datos, email: 'email-invalido' }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });

  it.each([7, 101])('400: rechaza una contraseña de %i caracteres', async (longitud) => {
    const respuesta = await alta({ ...datos, password: 'a'.repeat(longitud) }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });

  it.each([8, 100])('201: acepta una contraseña de %i caracteres', async (longitud) => {
    const password = 'a'.repeat(longitud);
    const respuesta = await alta({ ...datos, password }).expect(201);
    const { id } = respuesta.body as { id: string };

    const guardado = await operarios.findOneByOrFail({ id });
    expect(guardado.gestorId).toBe(gestorId);
    expect(guardado.estado).toBe(EstadoUsuario.ACTIVO);
    expect(await app.get(PasswordHasher).verificar(password, guardado.passwordHash)).toBe(true);
    expect(await operarios.countBy({ gestorId })).toBe(1);
  });

  it('409: impide duplicar el email en el mismo gestor y en otro gestor', async () => {
    const otroGestor = await crearGestor();
    const primera = await alta().expect(201);
    const { id } = primera.body as { id: string };

    await alta().expect(409);
    await alta(datos, tokenDe(Rol.GESTOR, otroGestor)).expect(409);

    expect(await operarios.countBy({ email: datos.email })).toBe(1);
    expect(await operarios.countBy({ gestorId: otroGestor })).toBe(0);
    expect(await operarios.findOneByOrFail({ id })).toMatchObject({ gestorId, email: datos.email });
  });

  it('401: rechaza la petición sin autenticación', async () => {
    const respuesta = await alta(datos, null).expect(401);

    await comprobarRechazo(respuesta, 401);
  });

  it.each([Rol.ADMIN, Rol.CLIENTE, Rol.OPERARIO])('403: deniega el alta al rol %s', async (rol) => {
    const respuesta = await alta(datos, tokenDe(rol, gestorId)).expect(403);

    await comprobarRechazo(respuesta, 403);
  });

  it('404: rechaza el alta si el gestor autenticado no existe', async () => {
    const inexistente = randomUUID();
    idsGestores.push(inexistente);
    const respuesta = await alta(datos, tokenDe(Rol.GESTOR, inexistente)).expect(404);

    await comprobarRechazo(respuesta, 404);
  });

  it.each([EstadoGestor.PENDIENTE, EstadoGestor.BAJA])(
    '409: rechaza el alta si el gestor está en estado %s',
    async (estado) => {
      const noActivo = await crearGestor(estado);
      const respuesta = await alta(datos, tokenDe(Rol.GESTOR, noActivo)).expect(409);

      await comprobarRechazo(respuesta, 409);
    },
  );

  it('400: impide elegir el identificador de otro gestor en la petición', async () => {
    const otroGestor = await crearGestor();
    const respuesta = await alta({ ...datos, gestorId: otroGestor }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });

  it('400: impide elegir un rol distinto en la petición', async () => {
    const respuesta = await alta({ ...datos, rol: Rol.ADMIN }).expect(400);

    await comprobarRechazo(respuesta, 400);
  });
});
