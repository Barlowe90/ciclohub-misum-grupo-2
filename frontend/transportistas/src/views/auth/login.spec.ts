/**
 * @jest-environment jsdom
 */

import '@testing-library/jest-dom';
import Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('Interfaz de inicio de sesión de transportistas', () => {
  const views = join(process.cwd(), 'src/views');
  const handlebars = Handlebars.create();

  handlebars.registerPartial(
    'formErrors',
    readFileSync(join(views, 'partials/formErrors.hbs'), 'utf8'),
  );

  const template = handlebars.compile(readFileSync(join(views, 'auth/login.hbs'), 'utf8'));

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('muestra el formulario de inicio de sesión', () => {
    document.body.innerHTML = template({});

    expect(document.querySelector('input[name="email"]')).toBeInTheDocument();

    expect(document.querySelector('input[name="password"]')).toHaveAttribute('type', 'password');

    expect(document.querySelector('button[type="submit"]')).toHaveTextContent('Entrar');

    expect(document.querySelector('form')).toHaveAttribute('action', '/auth/login');
  });

  it('no muestra errores inicialmente', () => {
    document.body.innerHTML = template({});

    expect(document.querySelector('[role="alert"]')).not.toBeInTheDocument();
  });

  it('muestra un error de credenciales incorrectas', () => {
    document.body.innerHTML = template({
      errors: ['Email o contraseña incorrectos.'],
    });

    expect(document.querySelector('[role="alert"]')).toBeInTheDocument();

    expect(document.querySelector('[role="alert"]')).toHaveTextContent(
      'Email o contraseña incorrectos.',
    );
  });

  it('conserva el correo pero no la contraseña', () => {
    document.body.innerHTML = template({
      errors: ['Email o contraseña incorrectos.'],
      values: {
        email: 'ana@ejemplo.com',
      },
    });

    expect(document.querySelector('input[name="email"]')).toHaveValue('ana@ejemplo.com');

    expect(document.querySelector('input[name="password"]')).toHaveValue('');
  });
});
