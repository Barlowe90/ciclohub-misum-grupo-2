import { TelefonoInvalidoError } from '../errors/cliente.errors';
import { Telefono } from './telefono';

describe('Telefono', () => {
  it('rechaza caracteres antes del número de teléfono', () => {
    expect(() => Telefono.crear('ABC+34600111222')).toThrow(TelefonoInvalidoError);
  });

  it('rechaza caracteres después del número de teléfono', () => {
    expect(() => Telefono.crear('+34600111222ABC')).toThrow(TelefonoInvalidoError);
  });

  it('normaliza los espacios y guiones del teléfono', () => {
    const telefono = Telefono.crear('+34 600-111-222');

    expect(telefono.valor).toBe('+34600111222');
  });
});
