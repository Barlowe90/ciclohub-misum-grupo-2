import { TelefonoInvalidoError } from '../errors/cliente.errors';

/** E.164: prefijo `+`, código de país y hasta 15 dígitos en total. */
const FORMATO_E164 = /^\+[1-9]\d{7,14}$/;

/** Teléfono en formato E.164, sin espacios ni guiones. */
export class Telefono {
  private constructor(readonly valor: string) {}

  static crear(valor: string): Telefono {
    const normalizado = valor.replace(/[\s-]/g, '');
    if (!FORMATO_E164.test(normalizado)) {
      throw new TelefonoInvalidoError(valor);
    }
    return new Telefono(normalizado);
  }

  equals(otro: Telefono): boolean {
    return this.valor === otro.valor;
  }
}
