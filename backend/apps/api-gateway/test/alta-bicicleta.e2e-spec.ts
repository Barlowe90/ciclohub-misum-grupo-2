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
import { EstadoBicicleta } from '../../flota/src/bicicletas/domain/estado-bicicleta';
import { Reloj } from '../../flota/src/shared/application/ports/reloj.port';

const AHORA = new Date('2026-12-28T10:00:00Z');

describe('SCRUM-15: alta de bicicletas a través de API Gateway', () => {
  let flota: INestApplication<App>;
  let gateway: INestApplication<App>;
  let dataSource: DataSource;
  let jwt: JwtService;

  const urlOriginal = process.env.FLOTA_BASE_URL;

  const crearGestor = async (
    plan: PlanSuscripcion = PlanSuscripcion.BASICO,
    activo = true,
  ): Promise<string> => {
    const id = randomUUID();

    await dataSource.getRepository(GestorFlotaEntity).insert({
      id,
      plan,
      activo,
    });

    return id;
  };

  const tokenDe = (gestorId?: string, rol = 'GESTOR'): string =>
    jwt.sign({
      sub: randomUUID(),
      rol,
      gestorId,
    });

  const crearEstacion = async (gestorId: string, capacidad = 10): Promise<string> => {
    const respuesta = await request(gateway.getHttpServer())
      .post('/estaciones')
      .set('Authorization', `Bearer ${tokenDe(gestorId)}`)
      .send({
        direccion: 'Estación de pruebas',
        lat: 37.9834,
        lon: -1.1299,
        capacidad,
      })
      .expect(201);

    const { id } = respuesta.body as { id: string };

    return id;
  };

  const datosBicicleta = (estacionId: string, codigo = 'BICI-001') => ({
    estacionId,
    codigo,
    modelo: 'Bicicleta urbana',
  });

  const alta = (token: string | undefined, body: object) => {
    const peticion = request(gateway.getHttpServer()).post('/bicicletas').send(body);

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

    const moduloFlota = await Test.createTestingModule({
      imports: [FlotaModule],
    })
      .overrideProvider(Reloj)
      .useValue({ ahora: () => AHORA })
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

  describe('alta válida', () => {
    it('201: registra la bicicleta y devuelve sus datos', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const datos = datosBicicleta(estacionId);

      const respuesta = await alta(tokenDe(gestorId), datos).expect(201);

      const { id } = respuesta.body as { id: string };

      expect(id).toMatch(/^[0-9a-f-]{36}$/i);

      expect(respuesta.body).toEqual({
        id,
        gestorId,
        ...datos,
        estado: EstadoBicicleta.DISPONIBLE,
        fechaAlta: AHORA.toISOString(),
      });

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(1);
      expect(estado.bicicletas[0]).toMatchObject({
        id,
        gestorId,
        codigo: datos.codigo,
        modelo: datos.modelo,
        estado: EstadoBicicleta.DISPONIBLE,
        fechaAlta: AHORA,
      });

      expect(estado.estancias).toHaveLength(1);
      expect(estado.estancias[0]).toMatchObject({
        bicicletaId: id,
        estacionId,
        fechaInicio: AHORA,
        fechaFin: null,
      });

      expect(estado.puntos.filter((punto) => punto.bicicletaId === id)).toHaveLength(1);

      expect(estado.puntos.filter((punto) => punto.bicicletaId === null)).toHaveLength(9);
    });
  });

  describe('código duplicado', () => {
    it('409: rechaza el código duplicado sin modificar los datos', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const token = tokenDe(gestorId);
      const datos = datosBicicleta(estacionId);

      await alta(token, datos).expect(201);

      const antes = await estadoPersistido();

      const respuesta = await alta(token, datos).expect(409);

      expect(respuesta.body).toMatchObject({
        statusCode: 409,
        message: 'El código de bicicleta ya está registrado',
      });

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('estación inválida', () => {
    it.each(['inexistente', 'ajena'])(
      '404: rechaza una estación %s sin modificar los datos',
      async (tipo) => {
        const gestorId = await crearGestor();

        await crearEstacion(gestorId);

        const estacionId =
          tipo === 'ajena' ? await crearEstacion(await crearGestor()) : randomUUID();

        const antes = await estadoPersistido();

        const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionId)).expect(404);

        expect(respuesta.body).toMatchObject({
          statusCode: 404,
          message: 'Estación no encontrada',
        });

        expect(await estadoPersistido()).toEqual(antes);
      },
    );
  });

  const ocuparAnclajes = async (
    gestorId: string,
    estacionId: string,
    cantidad: number,
  ): Promise<void> => {
    const token = tokenDe(gestorId);

    for (let i = 0; i < cantidad; i++) {
      await alta(token, datosBicicleta(estacionId, `OCUPADA-${i + 1}`)).expect(201);
    }
  };

  const crearBicicletasAlquiladas = async (
    gestorId: string,
    estacionId: string,
    cantidad: number,
  ): Promise<void> => {
    const fechaAlta = new Date('2026-12-27T08:00:00Z');
    const fechaAlquiler = new Date('2026-12-28T09:30:00Z');

    const bicicletas = Array.from({ length: cantidad }, (_, indice) => ({
      id: randomUUID(),
      gestorId,
      codigo: `PREVIA-${gestorId}-${indice + 1}`,
      modelo: 'Bicicleta previa',
      estado: EstadoBicicleta.ALQUILADA,
      fechaAlta,
    }));

    await dataSource.getRepository(BicicletaEntity).insert(bicicletas);

    await dataSource.getRepository(EstanciaBicicletaEntity).insert(
      bicicletas.map((bicicleta) => ({
        bicicletaId: bicicleta.id,
        estacionId,
        fechaInicio: fechaAlta,
        fechaFin: fechaAlquiler,
      })),
    );
  };

  describe('capacidad de la estación', () => {
    it('201: permite ocupar el último anclaje disponible', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 9);

      const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionId)).expect(201);

      expect(respuesta.body).toMatchObject({
        estacionId,
        gestorId,
        estado: EstadoBicicleta.DISPONIBLE,
      });

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(10);
      expect(estado.estancias).toHaveLength(10);

      expect(estado.puntos.every((punto) => punto.bicicletaId !== null)).toBe(true);
    });

    it('409: rechaza el alta cuando la estación está llena', async () => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      await ocuparAnclajes(gestorId, estacionId, 10);

      const antes = await estadoPersistido();

      const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionId)).expect(409);

      expect(respuesta.body).toMatchObject({
        statusCode: 409,
        message: 'La estación no tiene anclajes disponibles',
      });

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('límites del plan de suscripción', () => {
    it('201: permite registrar la bicicleta número 100 del plan Básico', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO);

      const estacionOrigen = await crearEstacion(gestorId);
      const estacionDestino = await crearEstacion(gestorId);

      await crearBicicletasAlquiladas(gestorId, estacionOrigen, 99);

      const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionDestino)).expect(201);

      expect(respuesta.body).toMatchObject({
        gestorId,
        estacionId: estacionDestino,
        estado: EstadoBicicleta.DISPONIBLE,
      });

      expect(await dataSource.getRepository(BicicletaEntity).countBy({ gestorId })).toBe(100);
    });

    it('409: rechaza la bicicleta número 101 del plan Básico', async () => {
      const gestorId = await crearGestor(PlanSuscripcion.BASICO);

      const estacionOrigen = await crearEstacion(gestorId);
      const estacionDestino = await crearEstacion(gestorId);

      await crearBicicletasAlquiladas(gestorId, estacionOrigen, 100);

      const antes = await estadoPersistido();

      const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionDestino)).expect(409);

      expect(respuesta.body).toMatchObject({
        statusCode: 409,
        message: 'Se ha alcanzado el límite de bicicletas del plan contratado',
      });

      expect(await estadoPersistido()).toEqual(antes);
    });

    it.each([100, 101])(
      '201: permite registrar una bicicleta Premium con %d existentes',
      async (actuales) => {
        const gestorId = await crearGestor(PlanSuscripcion.PREMIUM);

        const estacionOrigen = await crearEstacion(gestorId);
        const estacionDestino = await crearEstacion(gestorId);

        await crearBicicletasAlquiladas(gestorId, estacionOrigen, actuales);

        const respuesta = await alta(tokenDe(gestorId), datosBicicleta(estacionDestino)).expect(
          201,
        );

        expect(respuesta.body).toMatchObject({
          gestorId,
          estacionId: estacionDestino,
          estado: EstadoBicicleta.DISPONIBLE,
        });

        expect(await dataSource.getRepository(BicicletaEntity).countBy({ gestorId })).toBe(
          actuales + 1,
        );
      },
    );
  });

  describe('validación del identificador de estación', () => {
    it.each([undefined, null, '', 'no-es-un-uuid', 123])(
      '400: rechaza un identificador inválido: %p',
      async (valor) => {
        const gestorId = await crearGestor();
        const estacionId = await crearEstacion(gestorId);

        const antes = await estadoPersistido();

        const respuesta = await alta(tokenDe(gestorId), {
          ...datosBicicleta(estacionId),
          estacionId: valor,
        }).expect(400);

        expect(respuesta.body).toMatchObject({
          statusCode: 400,
          error: 'Bad Request',
        });

        const { message } = respuesta.body as { message: string[] };

        expect(message).toEqual(expect.arrayContaining([expect.stringContaining('estacionId')]));

        expect(await estadoPersistido()).toEqual(antes);
      },
    );
  });

  describe.each(['codigo', 'modelo'])('validación del campo %s', (campo) => {
    it.each([
      { caso: 'ausente', valor: undefined },
      { caso: 'nulo', valor: null },
      { caso: 'vacío', valor: '' },
      { caso: 'solo espacios', valor: '   ' },
      { caso: 'numérico', valor: 123 },
      { caso: 'objeto', valor: {} },
      { caso: 'longitud superior al máximo', valor: 'a'.repeat(256) },
      { caso: 'carácter de control', valor: 'texto\u0000' },
    ])('400: rechaza un valor $caso', async ({ valor }) => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const antes = await estadoPersistido();

      const respuesta = await alta(tokenDe(gestorId), {
        ...datosBicicleta(estacionId),
        [campo]: valor,
      }).expect(400);

      expect(respuesta.body).toMatchObject({
        statusCode: 400,
        error: 'Bad Request',
      });

      const { message } = respuesta.body as { message: string[] };

      expect(message).toEqual(expect.arrayContaining([expect.stringContaining(campo)]));

      expect(await estadoPersistido()).toEqual(antes);
    });
  });

  describe('valores límite válidos', () => {
    it.each([1, 254, 255])('201: permite código y modelo de %d caracteres', async (longitud) => {
      const gestorId = await crearGestor();
      const estacionId = await crearEstacion(gestorId);

      const codigo = 'C'.repeat(longitud);
      const modelo = 'M'.repeat(longitud);

      const respuesta = await alta(tokenDe(gestorId), {
        estacionId,
        codigo,
        modelo,
      }).expect(201);

      expect(respuesta.body).toMatchObject({
        codigo,
        modelo,
        gestorId,
        estacionId,
      });

      const estado = await estadoPersistido();

      expect(estado.bicicletas).toHaveLength(1);

      expect(estado.bicicletas[0]).toMatchObject({
        codigo,
        modelo,
      });
    });
  });
});
