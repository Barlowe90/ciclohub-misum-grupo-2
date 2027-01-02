import { EventBus, left, Periodo, right } from '@app/shared-kernel';
import { Suscripcion } from '../src/gestores/domain/entities/suscripcion';
import { EstadoSuscripcion } from '../src/gestores/domain/enums/estado-suscripcion';
import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';
import { PoliticaUso } from '../src/gestores/domain/value-objects/politica-uso';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { CodigoActivacionEntity } from '../src/codigos-activacion/infrastructure/out/persistence/codigo-activacion.entity';
import { Gestor } from '../src/gestores/domain/aggregates/gestor';
import { EstadoGestor } from '../src/gestores/domain/enums/estado-gestor';
import { GestorRepository } from '../src/gestores/domain/repositories/gestor.repository';
import { UsuariosModule } from '../src/usuarios.module';
import { NotificadorCodigo } from '../src/codigos-activacion/application/ports/notificador-codigo.port';
import { EnvioCodigoFallidoError } from '../src/codigos-activacion/domain/errors/codigo-activacion.errors';

/**
 * Se ejecuta contra la base indicada por DB_HOST, DB_NAME  y necesita JWT_SECRET. Se vacían las tablas antes de cada test.
 */
describe('POST /codigos-activacion (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: GestorRepository;
  let codigos: Repository<CodigoActivacionEntity>;
  let jwt: JwtService;

  /** Sustituye a Resend para que los tests no envíen correos. */
  const enviar = jest.fn();

  const crearGestor = async (
    estado: EstadoGestor = EstadoGestor.ACTIVO,
    cif = 'P3003000A',
  ): Promise<Gestor> => {
    const ahora = new Date();
    const gestor = Gestor.reconstruir({
      id: randomUUID(),
      nombre: 'Ayuntamiento de Murcia',
      cif,
      tipo: TipoGestor.AYUNTAMIENTO,
      estado,
      suscripcion:
        estado === EstadoGestor.PENDIENTE
          ? null
          : Suscripcion.reconstruir({
              id: randomUUID(),
              plan: PlanSuscripcion.BASICO,
              vigencia:
                estado === EstadoGestor.BAJA
                  ? Periodo.cerrado(ahora, ahora)
                  : Periodo.abierto(ahora),
              estado:
                estado === EstadoGestor.BAJA
                  ? EstadoSuscripcion.CANCELADA
                  : EstadoSuscripcion.ACTIVA,
            }),
      politicaUso: PoliticaUso.crear({
        limiteDiarioMin: 60,
        limiteSemanalMin: 180,
        maxReservaMin: 30,
      }),
    });
    await gestores.guardar(gestor);
    return gestor;
  };

  const tokenDeGestor = (gestorId: string): Promise<string> =>
    jwt.signAsync({ sub: randomUUID(), rol: 'GESTOR', gestorId });

  const generar = (token?: string, email = 'ana@ejemplo.com') => {
    const peticion = request(app.getHttpServer()).post('/codigos-activacion').send({ email });
    return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
  };

  const listar = (token?: string) => {
    const peticion = request(app.getHttpServer()).get('/codigos-activacion');
    return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
  };

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .overrideProvider(NotificadorCodigo)
      .useValue({ enviar })
      .compile();
    app = modulo.createNestApplication();
    await app.init();
    gestores = app.get(GestorRepository);
    codigos = app.get(DataSource).getRepository(CodigoActivacionEntity);
    jwt = new JwtService({ secret: process.env.JWT_SECRET, signOptions: { expiresIn: 3600 } });
  });

  beforeEach(async () => {
    enviar.mockReset().mockResolvedValue(right(undefined));
    await app.get(DataSource).query('TRUNCATE TABLE codigos_activacion, gestores, suscripciones');
  });

  afterAll(async () => {
    await app.close();
  });

  describe('generación válida', () => {
    it('201: devuelve un código válido y lo registra emitido y asociado al gestor', async () => {
      const gestor = await crearGestor();

      const respuesta = await generar(await tokenDeGestor(gestor.id)).expect(201);

      const body = respuesta.body as { id: string; codigo: string; validoHasta: string };
      expect(body.codigo).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
      expect(new Date(body.validoHasta).getTime()).toBeGreaterThan(Date.now());

      const fila = await codigos.findOneByOrFail({ id: body.id });
      expect(fila.gestorId).toBe(gestor.id);
      expect(fila.email).toBe('ana@ejemplo.com');
      expect(fila.estado).toBe('EMITIDO');
      expect(fila.validoHasta.toISOString()).toBe(body.validoHasta);
      expect(fila.usadoPor).toBeNull();
    });

    it('genera un código para un gestor activado por un administrador', async () => {
      const tokenAdmin = await jwt.signAsync({ sub: randomUUID(), rol: 'ADMIN' });
      const pendiente = await crearGestor(EstadoGestor.PENDIENTE);
      const activacion = await request(app.getHttpServer())
        .post('/gestores/activar')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({ gestorId: pendiente.id, plan: 'BASICO' })
        .expect(200);
      const { id: gestorId } = activacion.body as { id: string };
      const respuesta = await generar(await tokenDeGestor(gestorId)).expect(201);
      const { id } = respuesta.body as { id: string };
      expect((await codigos.findOneByOrFail({ id })).gestorId).toBe(gestorId);
    });

    it('guarda el hash del código y no el código en claro', async () => {
      const gestor = await crearGestor();

      const respuesta = await generar(await tokenDeGestor(gestor.id)).expect(201);

      const { id, codigo } = respuesta.body as { id: string; codigo: string };
      const fila = await codigos.findOneByOrFail({ id });
      const esperado = createHash('sha256').update(codigo.replace(/-/g, '')).digest('hex');
      expect(fila.codigoHash).toBe(esperado);
      expect(JSON.stringify(fila)).not.toContain(codigo);
    });
  });

  describe('envío al usuario', () => {
    const estadoDe = async (respuesta: request.Response) =>
      (await codigos.findOneByOrFail({ id: (respuesta.body as { id: string }).id })).estado;

    it('envía al usuario el mismo código que devuelve al gestor', async () => {
      const gestor = await crearGestor();

      const respuesta = await generar(await tokenDeGestor(gestor.id)).expect(201);

      const { codigo } = respuesta.body as { codigo: string };
      expect(enviar).toHaveBeenCalledTimes(1);
      expect(enviar).toHaveBeenCalledWith(
        expect.objectContaining({ codigo, email: { valor: 'ana@ejemplo.com' } }),
      );
    });

    it('reenvío: envía un código nuevo y anula el anterior de ese usuario', async () => {
      const token = await tokenDeGestor((await crearGestor()).id);
      const deLuis = await generar(token, 'luis@ejemplo.com').expect(201);
      const anterior = await generar(token).expect(201);

      const nuevo = await generar(token).expect(201);

      expect(await estadoDe(anterior)).toBe('REVOCADO');
      expect(await estadoDe(nuevo)).toBe('EMITIDO');
      expect(await estadoDe(deLuis)).toBe('EMITIDO');
    });

    it('502: si falla el correo, anula el código nuevo y conserva el anterior', async () => {
      const token = await tokenDeGestor((await crearGestor()).id);
      const anterior = await generar(token).expect(201);
      enviar.mockResolvedValue(left(new EnvioCodigoFallidoError()));

      await generar(token).expect(502);

      expect(await estadoDe(anterior)).toBe('EMITIDO');
      expect(await codigos.countBy({ estado: 'EMITIDO' })).toBe(1);
      expect(await codigos.countBy({ estado: 'REVOCADO' })).toBe(1);
    });
  });

  describe('consulta de códigos pendientes', () => {
    it('200: devuelve solo los códigos válidos y sin usar del gestor, sin el código', async () => {
      const gestor = await crearGestor();
      const token = await tokenDeGestor(gestor.id);
      const pendiente = (await generar(token).expect(201)).body as Record<string, string>;
      const usado = (await generar(token, 'luis@ejemplo.com').expect(201)).body as { id: string };
      const caducado = (await generar(token, 'eva@ejemplo.com').expect(201)).body as { id: string };
      await codigos.update(usado.id, { estado: 'USADO', usadoPor: randomUUID() });
      await codigos.update(caducado.id, {
        validoDesde: new Date(Date.now() - 120000),
        validoHasta: new Date(Date.now() - 60000),
      });
      const ajeno = await crearGestor(EstadoGestor.ACTIVO, 'P3003000B');
      await generar(await tokenDeGestor(ajeno.id)).expect(201);

      const respuesta = await listar(token).expect(200);

      // Solo sale el primero, los otros no (ni el caducado ni el del gestor ajeno)
      expect(respuesta.body).toEqual([
        { id: pendiente.id, email: 'ana@ejemplo.com', validoHasta: pendiente.validoHasta },
      ]);
    });

    it('200: devuelve una lista vacía si no hay códigos pendientes', async () => {
      await listar(await tokenDeGestor((await crearGestor()).id))
        .expect(200)
        .expect([]);
    });

    it('409: no lista los códigos de un gestor inactivo', async () => {
      const gestor = await crearGestor(EstadoGestor.SUSPENDIDO);
      await listar(await tokenDeGestor(gestor.id)).expect(409);
    });

    it('401 y 403: exige el token de un gestor', async () => {
      await listar().expect(401);
      await listar(await jwt.signAsync({ sub: randomUUID(), rol: 'ADMIN' })).expect(403);
    });
  });

  describe('gestor inactivo', () => {
    it.each([EstadoGestor.PENDIENTE, EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
      '409: rechaza la solicitud de un gestor %s y no genera ningún código',
      async (estado) => {
        const gestor = await crearGestor(estado);

        await generar(await tokenDeGestor(gestor.id)).expect(409);

        expect(await codigos.count()).toBe(0);
      },
    );

    it('404: rechaza un gestor que no existe y no genera ningún código', async () => {
      await generar(await tokenDeGestor(randomUUID())).expect(404);

      expect(await codigos.count()).toBe(0);
    });
  });

  describe('acceso no autorizado', () => {
    it('401: sin token', async () => {
      await generar().expect(401);
      expect(await codigos.count()).toBe(0);
    });

    it('403: con el token de un administrador', async () => {
      await crearGestor();
      const tokenAdmin = await jwt.signAsync({ sub: randomUUID(), rol: 'ADMIN' });

      await generar(tokenAdmin).expect(403);

      expect(await codigos.count()).toBe(0);
    });
  });

  describe('correo inválido', () => {
    it('400: rechaza un email no válido y no genera ningún código', async () => {
      const gestor = await crearGestor();

      await generar(await tokenDeGestor(gestor.id), 'ana@').expect(400);

      expect(await codigos.count()).toBe(0);
    });
  });
});
