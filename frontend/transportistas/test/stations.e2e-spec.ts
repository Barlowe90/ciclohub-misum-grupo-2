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
import { Transportista } from '../src/data/models';

describe('SCRUM-190 - Consulta de estaciones', () => {
  let app: NestExpressApplication;
  let transportista: Transportista;

  const credentials = {
    email: 'ana@ejemplo.com',
    password: 'secreta123',
  };

  const plaza: Station = {
    id: '1',
    nombre: 'Plaza Circular',
    direccion: 'Murcia',
    capacidad: 10,
    bicisDisponibles: 3,
    bicisAncladas: 4,
    huecosLibres: 6,
    disponibilidad: 'DISPONIBLE',
    operativa: true,
  };

  const campus: Station = {
    ...plaza,
    id: '2',
    nombre: 'Campus',
  };

  const data = {
    findTransportistaByEmail: jest.fn(),
    inscripciones: jest.fn(),
  };

  const cicloHub = {
    getStations: jest.fn(),
  };

  beforeAll(async () => {
    transportista = {
      id: 't-1',
      nombre: 'Ana López',
      email: credentials.email,
      password: await bcrypt.hash(credentials.password, 4),
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    })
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
    jest.resetAllMocks();

    data.findTransportistaByEmail.mockResolvedValue(transportista);
    data.inscripciones.mockResolvedValue(
      right([
        {
          id: 'i-1',
          transportistaId: 't-1',
          stationId: '1',
          createdAt: '2026-12-27T10:00:00.000Z',
        },
      ]),
    );
    cicloHub.getStations.mockResolvedValue(right([plaza, campus]));
  });

  afterAll(async () => {
    await app.close();
  });

  async function iniciarSesion() {
    const agente = request.agent(app.getHttpServer());

    await agente
      .post('/auth/login')
      .type('form')
      .send(credentials)
      .expect(302)
      .expect('Location', '/panel');

    return agente;
  }

  it('redirige al login cuando no hay sesión', async () => {
    await request(app.getHttpServer() as App)
      .get('/estaciones')
      .expect(302)
      .expect('Location', '/auth/login');

    expect(data.inscripciones).not.toHaveBeenCalled();
    expect(cicloHub.getStations).not.toHaveBeenCalled();
  });

  it('devuelve 401 si una petición JSON no tiene sesión', async () => {
    await request(app.getHttpServer() as App)
      .get('/estaciones')
      .set('Accept', 'application/json')
      .expect(401)
      .expect({
        statusCode: 401,
        message: 'Tu sesión ha caducado. Vuelve a entrar.',
      });
  });

  it('muestra las estaciones y distingue las inscripciones', async () => {
    const agente = await iniciarSesion();

    const respuesta = await agente.get('/estaciones').expect(200);

    expect(respuesta.headers['content-type']).toContain('text/html');
    expect(respuesta.text).toContain('Plaza Circular');
    expect(respuesta.text).toContain('Campus');
    expect(respuesta.text).toMatch(
      /data-station-id='1'\s+data-search='[^']*'\s+data-subscribed='true'/,
    );
    expect(respuesta.text).toMatch(
      /data-station-id='2'\s+data-search='[^']*'\s+data-subscribed='false'/,
    );
    expect(respuesta.text).toContain("id='subscribed-count'>1</strong>");
    expect(data.inscripciones).toHaveBeenCalledWith('t-1');
  });

  it('obtiene el identificador de la sesión y no de la query', async () => {
    const agente = await iniciarSesion();

    await agente.get('/estaciones?transportistaId=t-2').expect(200);

    expect(data.inscripciones).toHaveBeenCalledTimes(1);
    expect(data.inscripciones).toHaveBeenCalledWith('t-1');
  });

  it('muestra un mensaje cuando no hay estaciones', async () => {
    cicloHub.getStations.mockResolvedValue(right([]));
    const agente = await iniciarSesion();

    const respuesta = await agente.get('/estaciones').expect(200);

    expect(respuesta.text).toContain('No hay estaciones disponibles.');
    expect(respuesta.text).toContain("id='subscribed-count'>0</strong>");
    expect(respuesta.text).not.toContain('data-station-id=');
  });

  it.each([
    ['CICLOHUB_NO_DISPONIBLE', 'No se puede conectar con CicloHub.', 503],
    ['CONSULTA_ESTACIONES_FALLIDA', 'No se han podido consultar las estaciones.', 502],
    ['RESPUESTA_CICLOHUB_INVALIDA', 'La respuesta de estaciones no es válida.', 502],
  ])('muestra el error %s de la API', async (tipo, mensaje, status) => {
    cicloHub.getStations.mockResolvedValue(left({ tipo, mensaje }));
    const agente = await iniciarSesion();

    const respuesta = await agente.get('/estaciones').expect(status);

    expect(respuesta.text).toContain("role='alert'");
    expect(respuesta.text).toContain(mensaje);
    expect(respuesta.text).not.toContain("id='station-list'");
  });

  it.each([
    ['SERVIDOR_DATOS_NO_DISPONIBLE', 'No se puede conectar con el servidor de datos.', 503],
    ['CONSULTA_INSCRIPCIONES_FALLIDA', 'No se han podido consultar las inscripciones.', 502],
  ])('muestra el error %s al consultar inscripciones', async (tipo, mensaje, status) => {
    data.inscripciones.mockResolvedValue(left({ tipo, mensaje }));
    const agente = await iniciarSesion();

    const respuesta = await agente.get('/estaciones').expect(status);

    expect(respuesta.text).toContain("role='alert'");
    expect(respuesta.text).toContain(mensaje);
    expect(cicloHub.getStations).not.toHaveBeenCalled();
  });
});
