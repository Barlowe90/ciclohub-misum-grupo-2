import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { CicloHubService } from '../src/ciclohub/ciclohub.service';
import { Station } from '../src/ciclohub/ciclohub.types';
import { left, right } from '../src/common/either';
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

describe('SCRUM-192 - Desinscripción de una estación', () => {
  let app: NestExpressApplication;
  let guardadas: Inscripcion[];

  const arrancar = async () => {
    const password = await bcrypt.hash(CREDENCIALES.password, 4);
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DataService)
      .useValue({
        findTransportistaByEmail: () => Promise.resolve({ id: 't-1', nombre: 'Ana', password }),
        inscripciones: () => Promise.resolve(right([...guardadas])),
        borrarInscripcion: (id: string) => {
          guardadas = guardadas.filter((inscripcion) => inscripcion.id !== id);
          return Promise.resolve(right({}));
        },
      })
      .overrideProvider(CicloHubService)
      .useValue({ getStations: () => Promise.resolve(right([PLAZA])) })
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
    guardadas = [
      { id: 'i-1', transportistaId: 't-1', stationId: '1', createdAt: '2026-12-28T10:00:00.000Z' },
    ];
    await arrancar();
  });

  afterEach(async () => {
    await app.close();
  });

  it('confirma la desinscripción y la estación desaparece de mis estaciones', async () => {
    const agente = await iniciarSesion();

    await agente.delete('/estaciones/1/inscripcion').expect(204);

    const panel = await agente.get('/panel').expect(200);
    expect(panel.text).not.toContain('Plaza Circular');
    expect(panel.text).toContain('Todavía no estás inscrito en ninguna estación.');
  });

  it('informa del error y conserva la inscripción si falla al guardar', async () => {
    const mensaje = 'No se ha podido guardar la desinscripción.';
    jest
      .spyOn(app.get(DataService), 'borrarInscripcion')
      .mockResolvedValue(left({ tipo: 'BORRADO_INSCRIPCION_FALLIDO', mensaje }));
    const agente = await iniciarSesion();

    await agente
      .delete('/estaciones/1/inscripcion')
      .expect(502, { statusCode: 502, message: mensaje });

    const panel = await agente.get('/panel').expect(200);
    expect(panel.text).toContain('Plaza Circular');
  });

  it('rechaza una estación en la que no está inscrito', async () => {
    const agente = await iniciarSesion();

    await agente.delete('/estaciones/2/inscripcion').expect(404);

    expect(guardadas).toHaveLength(1);
  });

  it('exige haber iniciado sesión', async () => {
    await request(app.getHttpServer())
      .delete('/estaciones/1/inscripcion')
      .set('Accept', 'application/json')
      .expect(401);

    expect(guardadas).toHaveLength(1);
  });
});
