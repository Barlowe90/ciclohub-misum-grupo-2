import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { CicloHubService } from '../src/ciclohub/ciclohub.service';
import { Station } from '../src/ciclohub/ciclohub.types';
import { left, right } from '../src/common/either';
import { DataService } from '../src/data/data.service';

const CREDENCIALES = { email: 'ana@ejemplo.com', password: 'secreta123' };

const PLAZA: Station = {
  id: '1',
  nombre: 'Plaza Circular',
  direccion: 'Murcia',
  capacidad: 10,
  bicisDisponibles: 1,
  bicisAncladas: 1,
  huecosLibres: 9,
  disponibilidad: 'DISPONIBLE',
  operativa: true,
};

describe('Detalle de una estación', () => {
  let app: NestExpressApplication;

  const data = {
    findTransportistaByEmail: jest.fn(),
    inscripciones: jest.fn(),
    bicisEnTransito: jest.fn(),
  };
  const cicloHub = {
    getStation: jest.fn(),
    getStationBicycles: jest.fn(),
    getBicycles: jest.fn(),
  };

  beforeAll(async () => {
    const password = await bcrypt.hash(CREDENCIALES.password, 4);
    data.findTransportistaByEmail.mockResolvedValue({ id: 't-1', nombre: 'Ana', password });

    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DataService)
      .useValue(data)
      .overrideProvider(CicloHubService)
      .useValue(cicloHub)
      .compile();

    app = modulo.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    data.inscripciones.mockResolvedValue(
      right([{ id: 'i-1', transportistaId: 't-1', stationId: '1', createdAt: '' }]),
    );
    data.bicisEnTransito.mockResolvedValue(
      right([{ id: 'b-1', transportistaId: 't-1', bicycleId: 'BK-9' }]),
    );
    cicloHub.getStation.mockResolvedValue(right(PLAZA));
    cicloHub.getStationBicycles.mockResolvedValue(
      right([{ id: 'BK-1', modelo: 'Urbana', estado: 'DISPONIBLE' }]),
    );
    cicloHub.getBicycles.mockResolvedValue(
      right([{ id: 'BK-9', modelo: 'Plegable', estado: 'EN_TRANSITO' }]),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const abrirDetalle = async () => {
    const agente = request.agent(app.getHttpServer());
    await agente.post('/auth/login').type('form').send(CREDENCIALES).expect(302);
    return agente.get('/estaciones/1');
  };

  it('redirige al login cuando no hay sesión', async () => {
    await request(app.getHttpServer() as App)
      .get('/estaciones/1')
      .expect(302)
      .expect('Location', '/auth/login');
  });

  it('muestra el estado, las bicicletas de la estación y las que tengo en tránsito', async () => {
    const respuesta = await abrirDetalle();

    expect(respuesta.status).toBe(200);
    expect(respuesta.text).toContain('Plaza Circular');
    expect(respuesta.text).toContain('BK-1');
    expect(respuesta.text).toContain('BK-9');
    expect(respuesta.text).toContain('En tránsito');
    expect(respuesta.text).not.toContain('No disponible');
  });

  it.each([
    ['sin bicicletas', { bicisDisponibles: 0 }, 'No hay bicicletas disponibles.'],
    ['sin huecos', { huecosLibres: 0 }, 'No hay huecos libres.'],
  ])('indica la operación no disponible en una estación %s', async (_caso, cambio, motivo) => {
    cicloHub.getStation.mockResolvedValue(right({ ...PLAZA, ...cambio }));

    const respuesta = await abrirDetalle();

    expect(respuesta.text).toContain(motivo);
    expect(respuesta.text.match(/No disponible/g)).toHaveLength(1);
  });

  it('impide recoger y depositar si no estoy inscrito', async () => {
    data.inscripciones.mockResolvedValue(right([]));

    const respuesta = await abrirDetalle();

    expect(respuesta.text.match(/No estás inscrito en esta estación\./g)).toHaveLength(2);
  });

  it('responde 404 si la estación no existe', async () => {
    cicloHub.getStation.mockResolvedValue(
      left({ tipo: 'ESTACION_NO_ENCONTRADA', mensaje: 'La estación no existe.' }),
    );

    const respuesta = await abrirDetalle();

    expect(respuesta.status).toBe(404);
    expect(respuesta.text).toContain('La estación no existe.');
  });
});
