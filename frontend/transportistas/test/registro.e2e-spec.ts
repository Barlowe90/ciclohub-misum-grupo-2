import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { DataService } from '../src/data/data.service';
import { Transportista } from '../src/data/models';

const FORMULARIO = {
  nombre: 'Ana López',
  email: 'ana@ejemplo.com',
  password: 'secreta123',
  passwordConfirm: 'secreta123',
};

/** Aceptación de SCRUM-188: la aplicación completa con los datos en memoria. */
describe('Registro de transportistas (e2e)', () => {
  let app: NestExpressApplication;
  let guardados: Transportista[];

  /** Sustituye a json-server: guarda las cuentas en un array. */
  const datosEnMemoria = {
    findTransportistaByEmail: (email: string) =>
      Promise.resolve(guardados.find((t) => t.email === email) ?? null),
    createTransportista: (datos: Omit<Transportista, 'id'>) => {
      const creado = { id: String(guardados.length + 1), ...datos };
      guardados.push(creado);
      return Promise.resolve(creado);
    },
  };

  const enviar = (datos: Partial<typeof FORMULARIO>) =>
    request(app.getHttpServer() as App)
      .post('/auth/registro')
      .type('form')
      .send(datos);

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DataService)
      .useValue(datosEnMemoria)
      .compile();
    app = modulo.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  beforeEach(() => {
    guardados = [];
  });

  afterAll(async () => {
    await app.close();
  });

  it('muestra el formulario de registro', async () => {
    const { text } = await request(app.getHttpServer() as App)
      .get('/auth/registro')
      .expect(200);

    for (const campo of ['nombre', 'email', 'password', 'passwordConfirm']) {
      expect(text).toContain(`name="${campo}"`);
    }
    expect(text).not.toContain('Cuenta creada correctamente');
  });

  describe('dado un correo no registrado', () => {
    it('crea la cuenta y confirma el alta', async () => {
      const respuesta = await enviar(FORMULARIO).expect(302);

      const { text } = await request(app.getHttpServer() as App)
        .get(respuesta.headers.location)
        .expect(200);
      expect(text).toContain('Cuenta creada correctamente');

      expect(guardados).toHaveLength(1);
      expect(guardados[0]).toMatchObject({ nombre: 'Ana López', email: 'ana@ejemplo.com' });
    });
  });

  describe('dado un formulario incorrecto', () => {
    it.each([
      ['incompleto', { email: '' }, 'El email no tiene un formato válido.'],
      ['con un correo inválido', { email: 'ana@ejemplo' }, 'El email no tiene un formato válido.'],
      ['sin apellidos', { nombre: 'Ana' }, 'Indica tu nombre completo'],
    ])('%s: indica el error y no crea la cuenta', async (_caso, cambios, mensaje) => {
      const { text } = await enviar({ ...FORMULARIO, ...cambios }).expect(400);

      expect(text).toContain(mensaje);
      expect(guardados).toHaveLength(0);
    });

    it('con un correo ya registrado: indica el error y no crea otra cuenta', async () => {
      await enviar(FORMULARIO).expect(302);

      const { text } = await enviar({ ...FORMULARIO, email: 'ANA@ejemplo.com' }).expect(400);

      expect(text).toContain('Ya existe un transportista con ese email.');
      expect(guardados).toHaveLength(1);
    });

    it('conserva el nombre y el email, pero nunca la contraseña', async () => {
      const { text } = await enviar({ ...FORMULARIO, passwordConfirm: 'distinta1' }).expect(400);

      expect(text).toContain('value="Ana López"');
      expect(text).toContain('value="ana@ejemplo.com"');
      expect(text).not.toContain(FORMULARIO.password);
    });
  });

  describe('dado un registro correcto', () => {
    it('solo almacena el hash bcrypt de la contraseña', async () => {
      await enviar(FORMULARIO).expect(302);

      const [guardado] = guardados;
      expect(Object.keys(guardado).sort()).toEqual([
        'createdAt',
        'email',
        'id',
        'nombre',
        'password',
      ]);
      expect(await bcrypt.compare(FORMULARIO.password, guardado.password)).toBe(true);
      expect(JSON.stringify(guardado)).not.toContain(FORMULARIO.password);
    });
  });
});
