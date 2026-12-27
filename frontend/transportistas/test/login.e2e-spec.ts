import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { DataService } from '../src/data/data.service';
import { Transportista } from '../src/data/models';
import { CicloHubService } from '../src/ciclohub/ciclohub.service';
import { right } from '../src/common/either';

describe('SCRUM-189 - Inicio de sesión de transportistas', () => {
  let app: NestExpressApplication;
  let transportista: Transportista;

  const CREDENCIALES = {
    email: 'ana@ejemplo.com',
    password: 'secreta123',
  };

  beforeAll(async () => {
    transportista = {
      id: 't-1',
      nombre: 'Ana López',
      email: CREDENCIALES.email,
      password: await bcrypt.hash(CREDENCIALES.password, 4),
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(DataService)
      .useValue({
        findTransportistaByEmail: (email: string) =>
          Promise.resolve(email === transportista.email ? transportista : null),
        inscripciones: () => Promise.resolve(right([])),
      })
      .overrideProvider(CicloHubService)
      .useValue({ getStations: () => Promise.resolve(right([])) })
      .compile();

    app = modulo.createNestApplication<NestExpressApplication>();

    configureApp(app);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('inicia sesión y permite acceder al área privada', async () => {
    const agente = request.agent(app.getHttpServer());

    const respuesta = await agente
      .post('/auth/login')
      .type('form')
      .send(CREDENCIALES)
      .expect(302)
      .expect('Location', '/panel');

    expect(respuesta.headers['set-cookie']).toEqual(
      expect.arrayContaining([expect.stringContaining('transportistas.sid=')]),
    );

    const panel = await agente.get('/panel').expect(200);

    expect(panel.text).toContain('Hola, Ana López');
  });

  it.each([
    {
      email: CREDENCIALES.email,
      password: 'incorrecta',
    },
    {
      email: 'desconocido@ejemplo.com',
      password: CREDENCIALES.password,
    },
  ])('rechaza credenciales incorrectas', async (credenciales) => {
    const agente = request.agent(app.getHttpServer());

    const respuesta = await agente.post('/auth/login').type('form').send(credenciales).expect(401);

    expect(respuesta.text).toContain('Email o contraseña incorrectos.');

    expect(respuesta.headers['set-cookie']).toBeUndefined();

    await agente.get('/panel').expect(302).expect('Location', '/auth/login');
  });

  it('impide acceder al panel sin sesión', async () => {
    await request(app.getHttpServer() as App)
      .get('/panel')
      .expect(302)
      .expect('Location', '/auth/login');
  });

  it('impide acceder al panel con una sesión caducada', async () => {
    const respuesta = await request(app.getHttpServer() as App)
      .post('/auth/login')
      .type('form')
      .send(CREDENCIALES)
      .expect(302);

    const cookies: unknown = respuesta.headers['set-cookie'];

    const cookieHeader: unknown = Array.isArray(cookies) ? cookies[0] : cookies;

    if (typeof cookieHeader !== 'string') {
      throw new Error('No se ha recibido la cookie de sesión');
    }

    const cookie = cookieHeader.split(';')[0];

    const nueveHoras = 9 * 60 * 60 * 1000;

    const reloj = jest.spyOn(Date, 'now').mockReturnValue(Date.now() + nueveHoras);

    try {
      await request(app.getHttpServer() as App)
        .get('/panel')
        .set('Cookie', cookie)
        .expect(302)
        .expect('Location', '/auth/login');
    } finally {
      reloj.mockRestore();
    }
  });

  describe('Pruebas metamórficas', () => {
    async function autenticar(email: string) {
      const agente = request.agent(app.getHttpServer());

      const respuesta = await agente.post('/auth/login').type('form').send({
        email,
        password: CREDENCIALES.password,
      });

      const panel = await agente.get('/panel');

      return {
        status: respuesta.status,
        location: respuesta.headers.location,
        tieneCookie: Boolean(respuesta.headers['set-cookie']),
        panelStatus: panel.status,
        usuarioAutenticado: panel.text.includes(`Hola, ${transportista.nombre}`),
      };
    }

    it('RM-01: mantiene el resultado al convertir el correo a mayúsculas', async () => {
      const original = await autenticar(CREDENCIALES.email);

      const transformado = await autenticar(CREDENCIALES.email.toUpperCase());

      expect(original).toEqual({
        status: 302,
        location: '/panel',
        tieneCookie: true,
        panelStatus: 200,
        usuarioAutenticado: true,
      });

      expect(transformado).toEqual(original);
    });

    it('RM-02: mantiene el resultado al añadir espacios al correo', async () => {
      const original = await autenticar(CREDENCIALES.email);

      const transformado = await autenticar(`  ${CREDENCIALES.email}  `);

      expect(original).toEqual({
        status: 302,
        location: '/panel',
        tieneCookie: true,
        panelStatus: 200,
        usuarioAutenticado: true,
      });

      expect(transformado).toEqual(original);
    });
  });
});
