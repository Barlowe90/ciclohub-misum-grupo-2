import { EventBus } from '@app/shared-kernel';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { Gestor } from '../src/gestores/domain/aggregates/gestor';
import { PlanSuscripcion } from '../src/gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../src/gestores/domain/enums/tipo-gestor';
import { GestorRepository } from '../src/gestores/domain/repositories/gestor.repository';
import { PoliticaUso } from '../src/gestores/domain/value-objects/politica-uso';
import { UsuariosModule } from '../src/usuarios.module';

const POLITICA = { limiteDiarioMin: 60, limiteSemanalMin: 180, maxReservaMin: 30 };

/**
 * Se ejecuta contra la base indicada por DB_HOST y DB_NAME, y necesita JWT_SECRET.
 * Se vacían las tablas antes de cada test.
 */
describe('GET /gestores (e2e)', () => {
  let app: INestApplication<App>;

  const crearGestor = async (nombre: string, cif: string, plan?: PlanSuscripcion) => {
    const gestor = Gestor.registrar({
      id: randomUUID(),
      nombre,
      cif,
      tipo: TipoGestor.AYUNTAMIENTO,
      politicaUso: PoliticaUso.crear(POLITICA),
    });
    if (plan) {
      gestor.activar(plan, randomUUID(), new Date());
    }
    await app.get(GestorRepository).guardar(gestor);
    return gestor.id;
  };

  const consultar = (ruta: string, rol = 'ADMIN') => {
    const token = new JwtService({ secret: process.env.JWT_SECRET }).sign(
      { sub: randomUUID(), rol },
      { expiresIn: 3600 },
    );
    return request(app.getHttpServer()).get(ruta).set('Authorization', `Bearer ${token}`);
  };

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [UsuariosModule] })
      .overrideProvider(EventBus)
      .useValue({ publicar: jest.fn() })
      .compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  beforeEach(async () => {
    await app.get(DataSource).query('TRUNCATE TABLE codigos_activacion, gestores, suscripciones');
  });

  afterAll(async () => {
    await app.close();
  });

  it('200: lista los gestores por nombre, con sus datos, estado y plan', async () => {
    const murcia = await crearGestor('Murcia', 'P3003000A');
    const cartagena = await crearGestor('Cartagena', 'P3001600B', PlanSuscripcion.PREMIUM);

    const comunes = { tipo: 'AYUNTAMIENTO', politicaUso: POLITICA };
    // Comprobamos que Cartagena se lista antes que Murcia por el orden ASC
    await consultar('/gestores').expect(200, [
      {
        id: cartagena,
        nombre: 'Cartagena',
        cif: 'P3001600B',
        estado: 'ACTIVO',
        plan: 'PREMIUM',
        ...comunes,
      },
      {
        id: murcia,
        nombre: 'Murcia',
        cif: 'P3003000A',
        estado: 'PENDIENTE',
        plan: null,
        ...comunes,
      },
    ]);
  });

  it('200: devuelve una lista vacía si no hay gestores', async () => {
    await consultar('/gestores').expect(200, []);
  });

  it('200: devuelve el detalle de un gestor', async () => {
    const id = await crearGestor('Murcia', 'P3003000A', PlanSuscripcion.BASICO);
    await crearGestor('Cartagena', 'P3001600B');

    const respuesta = await consultar(`/gestores/${id}`).expect(200);

    expect(respuesta.body).toMatchObject({ id, estado: 'ACTIVO', plan: 'BASICO' });
  });

  it('404: con un gestor que no existe', async () => {
    await consultar(`/gestores/${randomUUID()}`).expect(404);
  });

  it('400: con un identificador que no es un UUID', async () => {
    await consultar('/gestores/no-es-un-uuid').expect(400);
  });

  it.each(['/gestores', `/gestores/${randomUUID()}`])(
    '401 y 403: deniega %s sin token o sin ser administrador',
    async (ruta) => {
      await request(app.getHttpServer()).get(ruta).expect(401);
      await consultar(ruta, 'GESTOR').expect(403);
    },
  );
});
