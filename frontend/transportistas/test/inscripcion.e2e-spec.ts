import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { CicloHubService } from '../src/ciclohub/ciclohub.service';
import { Station } from '../src/ciclohub/ciclohub.types';
import { right } from '../src/common/either';
import { DataService } from '../src/data/data.service';
import { Inscripcion } from '../src/data/models';

const CREDENCIALES = { email: 'ana@ejemplo.com', password: 'secreta123' };

const PLAZA: Station = {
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

describe('SCRUM-191 - Inscripción en una estación', () => {
  let app: NestExpressApplication;
  let guardadas: Inscripcion[];

  const arrancar = async () => {
    const password = await bcrypt.hash(CREDENCIALES.password, 4);
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DataService)
      .useValue({
        findTransportistaByEmail: () => Promise.resolve({ id: 't-1', nombre: 'Ana', password }),
        inscripciones: () => Promise.resolve(right([...guardadas])),
        crearInscripcion: (nueva: Omit<Inscripcion, 'id'>) => {
          const inscripcion = { ...nueva, id: `i-${guardadas.length + 1}` };
          guardadas.push(inscripcion);
          return Promise.resolve(right(inscripcion));
        },
      })
      .overrideProvider(CicloHubService)
      .useValue({
        getStations: () => Promise.resolve(right([PLAZA, { ...PLAZA, id: '2', nombre: 'Campus' }])),
      })
      .compile();

    app = modulo.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  };

  const iniciarSesion = async () => {
    const agente = request.agent(app.getHttpServer());
    await agente.post('/auth/login').type('form').send(CREDENCIALES).expect(302);
    return agente;
  };

  beforeEach(async () => {
    guardadas = [];
    await arrancar();
  });

  afterEach(async () => {
    await app.close();
  });

  it('confirma la inscripción y la estación aparece en mis estaciones', async () => {
    const agente = await iniciarSesion();

    const respuesta = await agente.post('/estaciones/1/inscripcion').expect(201);

    expect(respuesta.body).toMatchObject({ transportistaId: 't-1', stationId: '1' });
    const panel = await agente.get('/panel').expect(200);
    expect(panel.text).toContain('Plaza Circular');
    expect(panel.text).not.toContain('Campus');
  });

  it('evita el duplicado al repetir la inscripción', async () => {
    const agente = await iniciarSesion();
    await agente.post('/estaciones/1/inscripcion').expect(201);

    await agente
      .post('/estaciones/1/inscripcion')
      .expect(409, { statusCode: 409, message: 'Ya estás inscrito en Plaza Circular.' });

    expect(guardadas).toHaveLength(1);
  });

  it('conserva la inscripción al reiniciar el servidor', async () => {
    await (await iniciarSesion()).post('/estaciones/1/inscripcion').expect(201);

    await app.close();
    await arrancar();

    const panel = await (await iniciarSesion()).get('/panel').expect(200);
    expect(panel.text).toContain('Plaza Circular');
  });

  it('rechaza una estación que no existe', async () => {
    const agente = await iniciarSesion();

    await agente.post('/estaciones/999/inscripcion').expect(404);

    expect(guardadas).toHaveLength(0);
  });

  it('exige haber iniciado sesión', async () => {
    await request(app.getHttpServer())
      .post('/estaciones/1/inscripcion')
      .set('Accept', 'application/json')
      .expect(401);

    expect(guardadas).toHaveLength(0);
  });
});
