import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module';
import { FlotaModule } from '../../flota/src/flota.module';

import { BicicletaEntity } from '../../flota/src/bicicletas/infrastructure/out/persistence/bicicleta.entity';
import { EstanciaBicicletaEntity } from '../../flota/src/bicicletas/infrastructure/out/persistence/estancia-bicicleta.entity';
import { EstacionEntity } from '../../flota/src/estaciones/infrastructure/out/persistence/estacion.entity';
import { PuntoAnclajeEntity } from '../../flota/src/estaciones/infrastructure/out/persistence/punto-anclaje.entity';
import { GestorFlotaEntity } from '../../flota/src/gestores/infrastructure/out/persistence/gestor-flota.entity';

import { PlanSuscripcion } from '../../flota/src/gestores/domain/enums/plan-suscripcion';
import { EstadoBicicleta } from '../../flota/src/bicicletas/domain/enums/estado-bicicleta';
import { Reloj } from '../../flota/src/shared/application/ports/reloj.port';

const FECHA_ALTA = new Date('2026-12-28T10:00:00Z');
const FECHA_BAJA = new Date('2026-12-31T10:00:00Z');
const MOTIVO = 'Cuadro dañado';

describe('SCRUM-16: baja de bicicletas a través de API Gateway', () => {
  let flota: INestApplication<App>;
  let gateway: INestApplication<App>;
  let dataSource: DataSource;
  let jwt: JwtService;

  let gestorId: string;
  let estacionId: string;
  let bicicletaId: string;
  let ahora: Date;

  const urlOriginal = process.env.FLOTA_BASE_URL;

  const crearGestor = async (): Promise<string> => {
    const id = randomUUID();

    await dataSource.getRepository(GestorFlotaEntity).insert({
      id,
      plan: PlanSuscripcion.BASICO,
      activo: true,
    });

    return id;
  };

  const tokenDe = (gestorId: string, rol = 'GESTOR'): string =>
    jwt.sign({
      sub: randomUUID(),
      rol,
      gestorId,
    });

  const crearEstacion = async (gestorId: string): Promise<string> => {
    const respuesta = await request(gateway.getHttpServer())
      .post('/estaciones')
      .set('Authorization', `Bearer ${tokenDe(gestorId)}`)
      .send({
        direccion: 'Estación de pruebas',
        lat: 37.9834,
        lon: -1.1299,
        capacidad: 10,
      })
      .expect(201);

    const { id } = respuesta.body as { id: string };

    return id;
  };

  const crearBicicleta = async (gestorId: string, estacionId: string): Promise<string> => {
    const respuesta = await request(gateway.getHttpServer())
      .post('/bicicletas')
      .set('Authorization', `Bearer ${tokenDe(gestorId)}`)
      .send({
        estacionId,
        codigo: 'BICI-001',
        modelo: 'Bicicleta urbana',
      })
      .expect(201);

    const { id } = respuesta.body as { id: string };

    return id;
  };

  const baja = (id: string, token: string | undefined, body: object) => {
    const peticion = request(gateway.getHttpServer()).patch(`/bicicletas/${id}/baja`).send(body);

    return token ? peticion.set('Authorization', `Bearer ${token}`) : peticion;
  };

  const estadoPersistido = async () => ({
    gestores: await dataSource.getRepository(GestorFlotaEntity).find({ order: { id: 'ASC' } }),

    estaciones: await dataSource.getRepository(EstacionEntity).find({ order: { id: 'ASC' } }),

    bicicletas: await dataSource.getRepository(BicicletaEntity).find({ order: { id: 'ASC' } }),

    estancias: await dataSource
      .getRepository(EstanciaBicicletaEntity)
      .find({ order: { id: 'ASC' } }),

    puntos: await dataSource.getRepository(PuntoAnclajeEntity).find({ order: { id: 'ASC' } }),
  });

  beforeAll(async () => {
    const baseLocal = process.env.DB_NAME === 'ciclohub_flota_test';

    const baseCI = process.env.GITHUB_ACTIONS === 'true' && process.env.DB_NAME === 'ciclohub';

    const hostLocal = ['localhost', '127.0.0.1'].includes(process.env.DB_HOST ?? '');

    if (!hostLocal || (!baseLocal && !baseCI)) {
      throw new Error('Las pruebas solo pueden ejecutarse sobre PostgreSQL de pruebas');
    }

    ahora = FECHA_ALTA;

    const moduloFlota = await Test.createTestingModule({
      imports: [FlotaModule],
    })
      .overrideProvider(Reloj)
      .useValue({ ahora: () => ahora })
      .compile();

    flota = moduloFlota.createNestApplication();

    await flota.listen(0, '127.0.0.1');

    process.env.FLOTA_BASE_URL = await flota.getUrl();

    const moduloGateway = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    gateway = moduloGateway.createNestApplication();

    await gateway.init();

    dataSource = flota.get(DataSource);

    jwt = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    });
  });

  beforeEach(async () => {
    await dataSource.query(`
      TRUNCATE TABLE
        estancias_bicicleta,
        puntos_anclaje,
        bicicletas,
        estaciones,
        gestores_flota
    `);

    ahora = FECHA_ALTA;

    gestorId = await crearGestor();
    estacionId = await crearEstacion(gestorId);
    bicicletaId = await crearBicicleta(gestorId, estacionId);

    ahora = FECHA_BAJA;
  });

  afterAll(async () => {
    if (urlOriginal === undefined) {
      delete process.env.FLOTA_BASE_URL;
    } else {
      process.env.FLOTA_BASE_URL = urlOriginal;
    }

    await gateway?.close();
    await flota?.close();
  });

  describe('baja válida', () => {
    it('200: da de baja la bicicleta, cierra su estancia y libera el anclaje', async () => {
      const respuesta = await baja(bicicletaId, tokenDe(gestorId), { motivo: MOTIVO }).expect(200);

      expect(respuesta.body).toMatchObject({
        id: bicicletaId,
        estado: EstadoBicicleta.BAJA,
        fechaBaja: FECHA_BAJA.toISOString(),
        motivoBaja: MOTIVO,
      });

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(1);

      expect(estado.bicicletas[0]).toMatchObject({
        id: bicicletaId,
        gestorId,
        estado: EstadoBicicleta.BAJA,
        fechaBaja: FECHA_BAJA,
        motivoBaja: MOTIVO,
      });

      expect(estado.estancias).toHaveLength(1);

      expect(estado.estancias[0]).toMatchObject({
        bicicletaId,
        estacionId,
        fechaInicio: FECHA_ALTA,
        fechaFin: FECHA_BAJA,
      });

      expect(estado.puntos.filter((punto) => punto.bicicletaId === bicicletaId)).toHaveLength(0);

      expect(estado.puntos.filter((punto) => punto.bicicletaId === null)).toHaveLength(10);
    });
  });

  describe('validación del motivo', () => {
    it.each([
      { caso: 'ausente', valor: undefined },
      { caso: 'nulo', valor: null },
      { caso: 'vacío', valor: '' },
      { caso: 'solo espacios', valor: '   ' },
      { caso: 'numérico', valor: 123 },
      { caso: 'longitud superior al máximo', valor: 'A'.repeat(256) },
    ])('400: rechaza un motivo $caso', async ({ valor }) => {
      const antes = await estadoPersistido();

      await baja(bicicletaId, tokenDe(gestorId), {
        motivo: valor,
      }).expect(400);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it.each([1, 255])('200: permite un motivo de %d caracteres', async (longitud) => {
      const motivo = 'A'.repeat(longitud);

      const respuesta = await baja(bicicletaId, tokenDe(gestorId), { motivo }).expect(200);

      expect(respuesta.body).toMatchObject({
        estado: EstadoBicicleta.BAJA,
        motivoBaja: motivo,
      });
    });
  });

  describe('restricciones de negocio', () => {
    it('404: rechaza la baja de una bicicleta inexistente', async () => {
      const antes = await estadoPersistido();

      await baja(randomUUID(), tokenDe(gestorId), {
        motivo: MOTIVO,
      }).expect(404);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('404: impide dar de baja una bicicleta de otro gestor', async () => {
      const otroGestor = await crearGestor();

      const antes = await estadoPersistido();

      await baja(bicicletaId, tokenDe(otroGestor), {
        motivo: MOTIVO,
      }).expect(404);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('409: rechaza una segunda baja sin modificar los datos', async () => {
      const token = tokenDe(gestorId);

      await baja(bicicletaId, token, {
        motivo: MOTIVO,
      }).expect(200);

      const antes = await estadoPersistido();

      await baja(bicicletaId, token, {
        motivo: 'Otro motivo',
      }).expect(409);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it('400: rechaza un identificador inválido', async () => {
      const antes = await estadoPersistido();

      await baja('no-es-un-uuid', tokenDe(gestorId), {
        motivo: MOTIVO,
      }).expect(400);

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('seguridad', () => {
    it('401: rechaza una solicitud sin autenticación', async () => {
      const antes = await estadoPersistido();

      await baja(bicicletaId, undefined, {
        motivo: MOTIVO,
      }).expect(401);

      expect(await estadoPersistido()).toEqual(antes);
    });

    it.each(['ADMIN', 'CLIENTE'])('403: rechaza una solicitud con rol %s', async (rol) => {
      const antes = await estadoPersistido();

      await baja(bicicletaId, tokenDe(gestorId, rol), {
        motivo: MOTIVO,
      }).expect(403);

      expect(await estadoPersistido()).toEqual(antes);
    });
  });
});
