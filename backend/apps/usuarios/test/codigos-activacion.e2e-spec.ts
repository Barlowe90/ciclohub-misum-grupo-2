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

/**
 * Se ejecuta contra la base indicada por DB_HOST, DB_NAME  y necesita JWT_SECRET. Se vacían las tablas antes de cada test.
 */
describe('POST /codigos-activacion (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: GestorRepository;
  let codigos: Repository<CodigoActivacionEntity>;
  let jwt: JwtService;

  const crearGestor = async (estado: EstadoGestor = EstadoGestor.ACTIVO): Promise<Gestor> => {
    const gestor = Gestor.reconstruir({
      id: randomUUID(),
      nombre: 'Ayuntamiento de Murcia',
      estado,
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

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] }).compile();
    app = modulo.createNestApplication();
    await app.init();
    gestores = app.get(GestorRepository);
    codigos = app.get(DataSource).getRepository(CodigoActivacionEntity);
    jwt = new JwtService({ secret: process.env.JWT_SECRET });
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE TABLE codigos_activacion, gestores');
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

  describe('gestor inactivo', () => {
    it('409: rechaza la solicitud y no genera ningún código', async () => {
      const gestor = await crearGestor(EstadoGestor.SUSPENDIDO);

      await generar(await tokenDeGestor(gestor.id)).expect(409);

      expect(await codigos.count()).toBe(0);
    });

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
