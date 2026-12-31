import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { UsuariosModule } from '../../usuarios/src/usuarios.module';
import { AdministradorEntity } from '../../usuarios/src/administradores/infrastructure/out/persistence/administrador.entity';
import { ScryptPasswordHasher } from '../../usuarios/src/shared/infrastructure/security/scrypt-password-hasher';
import { CodigoActivacionEntity } from '../../usuarios/src/codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { EstadoGestor } from '../../usuarios/src/gestores/domain/enums/estado-gestor';
import { EstadoSuscripcion } from '../../usuarios/src/gestores/domain/enums/estado-suscripcion';
import { PlanSuscripcion } from '../../usuarios/src/gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../../usuarios/src/gestores/domain/enums/tipo-gestor';
import { GestorEntity } from '../../usuarios/src/gestores/infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from '../../usuarios/src/gestores/infrastructure/out/persistence/suscripcion.entity';
import { EventBus, right } from '@app/shared-kernel';
import { NotificadorCodigo } from '../../usuarios/src/codigos-activacion/application/ports/notificador-codigo.port';

describe('SCRUM-28: crear y activar un gestor (aceptación a través del API Gateway)', () => {
  let usuarios: INestApplication<App>;
  let gateway: INestApplication<App>;
  let gestores: Repository<GestorEntity>;
  let suscripciones: Repository<SuscripcionEntity>;
  let administradores: Repository<AdministradorEntity>;
  let codigos: Repository<CodigoActivacionEntity>;
  let jwt: JwtService;
  let tokenAdmin: string;
  let gestorId: string;
  let pendiente: GestorEntity;
  let totalSuscripciones: number;

  const adminId = randomUUID();
  const email = `a${randomBytes(6).toString('hex')}@test.local`;
  const password = randomUUID();
  const urlOriginal = process.env.USUARIOS_BASE_URL;

  beforeAll(async () => {
    // Usuarios escucha en un puerto libre para que el gateway use su cliente HTTP real.
    const moduloUsuarios = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .overrideProvider(NotificadorCodigo)
      .useValue({ enviar: () => Promise.resolve(right(undefined)) })
      .compile();
    usuarios = moduloUsuarios.createNestApplication();
    await usuarios.listen(0, '127.0.0.1');

    const dataSource = moduloUsuarios.get(DataSource);
    gestores = dataSource.getRepository(GestorEntity);
    suscripciones = dataSource.getRepository(SuscripcionEntity);
    administradores = dataSource.getRepository(AdministradorEntity);
    codigos = dataSource.getRepository(CodigoActivacionEntity);

    await administradores.insert({
      id: adminId,
      email,
      nombre: 'Administrador de aceptación',
      passwordHash: await new ScryptPasswordHasher().hashear(password),
      fechaAlta: new Date(),
    });

    process.env.USUARIOS_BASE_URL = await usuarios.getUrl();
    const moduloGateway = await Test.createTestingModule({ imports: [AppModule] }).compile();
    gateway = moduloGateway.createNestApplication();
    await gateway.init();

    // El token de administrador se obtiene mediante el login real del gateway.
    const login = await request(gateway.getHttpServer())
      .post('/administradores/login')
      .send({ email, password })
      .expect(200);
    tokenAdmin = (login.body as { accessToken: string }).accessToken;
    expect(typeof tokenAdmin).toBe('string');
    expect(tokenAdmin.length).toBeGreaterThan(0);

    // Aún no existe login de gestores. Se firman tokens de prueba con ese rol.
    jwt = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    });
  });

  beforeEach(async () => {
    gestorId = randomUUID();
    let cif: string;
    do {
      cif = `P${randomInt(10000000).toString().padStart(7, '0')}A`;
    } while (await gestores.existsBy({ cif }));
    pendiente = await gestores.save(
      gestores.create({
        id: gestorId,
        nombre: 'Ayuntamiento de aceptación',
        cif,
        tipo: TipoGestor.AYUNTAMIENTO,
        estado: EstadoGestor.PENDIENTE,
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
        suscripcion: null,
      }),
    );
    totalSuscripciones = await suscripciones.count();
  });

  const recargar = () =>
    gestores.findOneOrFail({
      where: { id: gestorId },
      relations: { suscripcion: true },
    });

  const activar = (datos: { gestorId?: string; plan?: string | null }, token?: string) => {
    const peticion = request(gateway.getHttpServer()).post('/gestores/activar').send(datos);
    return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
  };

  const solicitud = (plan = 'BASICO') => ({ gestorId, plan });

  const comprobarSinCambios = async () => {
    expect(await recargar()).toEqual(pendiente);
    expect(await suscripciones.count()).toBe(totalSuscripciones);
  };

  const tokenGestor = () => jwt.signAsync({ sub: randomUUID(), rol: 'GESTOR', gestorId });

  afterEach(async () => {
    // Se eliminan exclusivamente los datos creados por este escenario.
    if (gestores && gestorId) {
      const gestor = await gestores.findOne({
        where: { id: gestorId },
        relations: { suscripcion: true },
      });
      await codigos.delete({ gestorId });
      if (gestor) {
        await gestores.delete(gestor.id);
        if (gestor.suscripcion) {
          await suscripciones.delete(gestor.suscripcion.id);
        }
      }
    }
  });

  afterAll(async () => {
    try {
      if (administradores) {
        await administradores.delete(adminId);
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

  it.each([
    { plan: 'BASICO', limites: { maxEstaciones: 10, maxBicicletas: 100, anclajesPorEstacion: 10 } },
    { plan: 'PREMIUM', limites: null },
  ])(
    'activa el gestor existente con plan $plan y devuelve sus límites',
    async ({ plan, limites }) => {
      await activar(solicitud(plan), tokenAdmin).expect(200).expect({
        id: gestorId,
        nombre: pendiente.nombre,
        cif: pendiente.cif,
        estado: EstadoGestor.ACTIVO,
        plan,
        limites,
      });

      const activado = await recargar();
      expect(activado).toMatchObject({
        ...pendiente,
        estado: EstadoGestor.ACTIVO,
        suscripcion: { plan, estado: 'ACTIVA', fin: null },
      });
      expect(activado.suscripcion?.inicio).toBeInstanceOf(Date);
      expect(await suscripciones.count()).toBe(totalSuscripciones + 1);
    },
  );

  it.each(['BASICO', 'PREMIUM'])(
    'habilita la generación de códigos de usuario tras activar con plan %s',
    async (plan) => {
      const token = await tokenGestor();

      const generarCodigo = () =>
        request(gateway.getHttpServer())
          .post('/codigos-activacion')
          .set('Authorization', `Bearer ${token}`)
          .send({ email: 'ana@ejemplo.com' });

      await generarCodigo().expect(409);
      expect(await codigos.countBy({ gestorId })).toBe(0);

      await activar(solicitud(plan), tokenAdmin).expect(200);

      const respuesta = await generarCodigo().expect(201);
      const { id } = respuesta.body as { id: string };
      expect(await codigos.findOneByOrFail({ id })).toMatchObject({ gestorId, estado: 'EMITIDO' });
    },
  );

  it.each([undefined, null, '', 'GOLD'])(
    'rechaza el plan %s sin cambiar el gestor',
    async (plan) => {
      const respuesta = await activar({ gestorId, plan }, tokenAdmin).expect(400);
      expect(respuesta.body).toMatchObject({ statusCode: 400 });
      expect(Array.isArray((respuesta.body as { message: unknown }).message)).toBe(true);
      await comprobarSinCambios();
    },
  );

  it('rechaza la solicitud sin autenticación', async () => {
    const respuesta = await activar(solicitud()).expect(401);
    expect(respuesta.body).toMatchObject({ statusCode: 401 });
    await comprobarSinCambios();
  });

  it('rechaza un token inválido', async () => {
    const respuesta = await activar(solicitud(), 'invalido').expect(401);
    expect(respuesta.body).toMatchObject({ statusCode: 401 });
    await comprobarSinCambios();
  });

  it('rechaza un token de administrador caducado', async () => {
    const token = await jwt.signAsync({ sub: adminId, rol: 'ADMIN' }, { expiresIn: -1 });
    const respuesta = await activar(solicitud(), token).expect(401);
    expect(respuesta.body).toMatchObject({ statusCode: 401 });
    await comprobarSinCambios();
  });

  it('rechaza a un gestor que intenta activar un gestor', async () => {
    const respuesta = await activar(solicitud(), await tokenGestor()).expect(403);
    expect(respuesta.body).toMatchObject({ statusCode: 403 });
    await comprobarSinCambios();
  });

  it('rechaza la activación de un gestor inexistente', async () => {
    const id = randomUUID();
    const respuesta = await activar({ gestorId: id, plan: 'BASICO' }, tokenAdmin).expect(404);
    expect(respuesta.body).toMatchObject({ statusCode: 404 });
    expect(await gestores.findOneBy({ id })).toBeNull();
    await comprobarSinCambios();
  });

  it('rechaza un identificador de gestor inválido', async () => {
    const respuesta = await activar({ gestorId: 'no-uuid', plan: 'BASICO' }, tokenAdmin).expect(
      400,
    );
    expect(respuesta.body).toMatchObject({ statusCode: 400 });
    await comprobarSinCambios();
  });

  it('rechaza una segunda activación y conserva la suscripción inicial', async () => {
    await activar(solicitud(), tokenAdmin).expect(200);
    const activado = await recargar();

    const respuesta = await activar(solicitud('PREMIUM'), tokenAdmin).expect(409);
    expect(respuesta.body).toMatchObject({ statusCode: 409 });
    expect(await recargar()).toEqual(activado);
    expect(await suscripciones.count()).toBe(totalSuscripciones + 1);
  });

  it.each([EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
    'rechaza la primera activación si el gestor está %s',
    async (estado) => {
      const inicio = new Date('2026-01-01T00:00:00Z');
      // Se prepara un estado persistido sin implementar operaciones de otras HU.
      await gestores.save({
        ...pendiente,
        estado,
        suscripcion: {
          id: randomUUID(),
          plan: PlanSuscripcion.BASICO,
          estado:
            estado === EstadoGestor.BAJA ? EstadoSuscripcion.CANCELADA : EstadoSuscripcion.ACTIVA,
          inicio,
          fin: estado === EstadoGestor.BAJA ? new Date('2026-01-02T00:00:00Z') : null,
        },
      });
      const anterior = await recargar();
      const antes = await suscripciones.count();

      const respuesta = await activar(solicitud('PREMIUM'), tokenAdmin).expect(409);

      expect(respuesta.body).toMatchObject({ statusCode: 409 });
      expect(await recargar()).toEqual(anterior);
      expect(await suscripciones.count()).toBe(antes);
    },
  );

  it('admite solo una de dos activaciones simultáneas', async () => {
    const respuestas = await Promise.all([
      activar(solicitud('BASICO'), tokenAdmin),
      activar(solicitud('PREMIUM'), tokenAdmin),
    ]);

    expect(respuestas.map(({ status }) => status).sort()).toEqual([200, 409]);
    const plan = respuestas[0].status === 200 ? 'BASICO' : 'PREMIUM';
    expect(await recargar()).toMatchObject({
      estado: EstadoGestor.ACTIVO,
      suscripcion: { plan, estado: 'ACTIVA' },
    });
    expect(await suscripciones.count()).toBe(totalSuscripciones + 1);
  });

  describe('Creación del gestor', () => {
    let cifNuevo: string;

    beforeEach(async () => {
      cifNuevo = '';

      do {
        cifNuevo = `P${randomInt(10000000).toString().padStart(7, '0')}A`;
      } while (await gestores.existsBy({ cif: cifNuevo }));
    });

    const datos = () => ({
      nombre: 'Ayuntamiento de pruebas',
      cif: cifNuevo,
      tipo: TipoGestor.AYUNTAMIENTO,
      politicaUso: {
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
      },
    });

    const crear = (body: ReturnType<typeof datos>) =>
      request(gateway.getHttpServer())
        .post('/gestores')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send(body);

    afterEach(async () => {
      if (!cifNuevo) {
        return;
      }

      const creados = await gestores.find({
        where: { cif: cifNuevo },
        relations: { suscripcion: true },
      });

      for (const gestor of creados) {
        await codigos.delete({ gestorId: gestor.id });
        await gestores.delete(gestor.id);

        if (gestor.suscripcion) {
          await suscripciones.delete(gestor.suscripcion.id);
        }
      }
    });

    it('crea un gestor pendiente sin suscripción', async () => {
      const respuesta = await crear(datos()).expect(201);
      const { id } = respuesta.body as { id: string };

      expect(respuesta.body).toMatchObject({
        nombre: datos().nombre,
        cif: cifNuevo,
        tipo: TipoGestor.AYUNTAMIENTO,
        estado: EstadoGestor.PENDIENTE,
      });

      const persistido = await gestores.findOneOrFail({
        where: { cif: cifNuevo },
        relations: { suscripcion: true },
      });

      expect(persistido).toMatchObject({
        id,
        estado: EstadoGestor.PENDIENTE,
        suscripcion: null,
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
      });

      expect(await suscripciones.count()).toBe(totalSuscripciones);
    });

    it('rechaza la creación de un gestor con CIF duplicado', async () => {
      await crear(datos()).expect(201);
      await crear(datos()).expect(409);

      expect(await gestores.countBy({ cif: cifNuevo })).toBe(1);
      expect(await suscripciones.count()).toBe(totalSuscripciones);
    });

    it('rechaza una política de uso inválida sin guardar el gestor', async () => {
      await crear({
        ...datos(),
        politicaUso: {
          limiteDiarioMin: 60,
          limiteSemanalMin: 59,
          maxReservaMin: 30,
        },
      }).expect(400);

      expect(await gestores.countBy({ cif: cifNuevo })).toBe(0);
      expect(await suscripciones.count()).toBe(totalSuscripciones);
    });

    it('crea y activa el mismo gestor mediante el API Gateway', async () => {
      const respuesta = await crear(datos()).expect(201);
      const { id } = respuesta.body as { id: string };

      await activar({ gestorId: id, plan: 'BASICO' }, tokenAdmin).expect(200);

      const persistido = await gestores.findOneOrFail({
        where: { cif: cifNuevo },
        relations: { suscripcion: true },
      });

      expect(persistido).toMatchObject({
        id,
        estado: EstadoGestor.ACTIVO,
        suscripcion: {
          plan: PlanSuscripcion.BASICO,
          estado: EstadoSuscripcion.ACTIVA,
        },
      });

      expect(await gestores.countBy({ cif: cifNuevo })).toBe(1);
      expect(await suscripciones.count()).toBe(totalSuscripciones + 1);
    });
  });
});
