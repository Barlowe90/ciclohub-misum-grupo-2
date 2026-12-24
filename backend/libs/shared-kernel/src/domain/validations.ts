import { DatoObligatorioError } from './validation-errors';

export function textoObligatorio(valor: string | undefined, campo: string): string {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new DatoObligatorioError(campo);
  }

  return valor.trim();
}
