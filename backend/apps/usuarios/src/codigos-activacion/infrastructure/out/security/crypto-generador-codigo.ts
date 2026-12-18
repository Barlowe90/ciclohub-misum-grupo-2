import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { GeneradorCodigo } from '../../../application/ports/generador-codigo.port';

/** Base32 de Crockford: sin I, L, O ni U. Utilizando 3 grupos de 4 carácteres cada uno*/

export const ALFABETO_CODIGO = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const GRUPOS = 3;
const CARACTERES_POR_GRUPO = 4;

/** Genera códigos como `7K2M-QX9D-4HRT`: 12 caracteres aleatorios. */
@Injectable()
export class CryptoGeneradorCodigo extends GeneradorCodigo {
  generar(): string {
    return Array.from({ length: GRUPOS }, () =>
      Array.from(
        { length: CARACTERES_POR_GRUPO },
        () => ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)],
      ).join(''),
    ).join('-');
  }
}
