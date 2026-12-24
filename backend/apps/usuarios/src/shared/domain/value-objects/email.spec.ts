import { EmailInvalidoError } from '../errors/email-invalido.error';
import { Email } from './email';

describe('Email', () => {
  it('guarda el email en minúsculas y sin espacios', () => {
    expect(Email.crear('  Ana@Example.COM ').valor).toBe('ana@example.com');
  });

  it('dos emails iguales son equals', () => {
    expect(Email.crear('a@b.es').equals(Email.crear('a@b.es'))).toBe(true);
  });

  it('dos emails distintos no son equals', () => {
    expect(Email.crear('a@b.es').equals(Email.crear('c@b.es'))).toBe(false);
  });

  it.each([
    ['vacío', ''],
    ['sin arroba', 'ana'],
    ['sin dominio', 'ana@'],
  ])('rechaza un email %s', (_caso, valor) => {
    expect(() => Email.crear(valor)).toThrow(EmailInvalidoError);
  });

  it('acepta un email de 150 caracteres', () => {
    const email = `${'a'.repeat(145)}@b.es`;

    expect(Email.crear(email).valor).toHaveLength(150);
  });

  it('rechaza un email de 151 caracteres', () => {
    const email = `${'a'.repeat(146)}@b.es`;

    expect(() => Email.crear(email)).toThrow(EmailInvalidoError);
  });
});
