import { EmailInvalidoError } from '../errors/email-invalido.error';

export const LONGITUD_MAXIMA_EMAIL = 150;
const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Email normalizado a minúsculas y sin espacios. */
export class Email {
  private constructor(readonly valor: string) {}

  static crear(valor: string): Email {
    const normalizado = valor.trim().toLowerCase();
    if (normalizado.length > LONGITUD_MAXIMA_EMAIL || !FORMATO_EMAIL.test(normalizado)) {
      throw new EmailInvalidoError(valor);
    }
    return new Email(normalizado);
  }

  equals(otro: Email): boolean {
    return this.valor === otro.valor;
  }
}
