import { Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { HashCodigo } from '../../../application/ports/hash-codigo.port';

/**
 * SHA-256 del código normalizado quitando las mayúsculas y guiones,
 * de modo que `7k2m qx9d 4hrt` y `7K2M-QX9D-4HRT` den el mismo hash.
 */
@Injectable()
export class Sha256HashCodigo extends HashCodigo {
  calcular(codigo: string): string {
    const normalizado = codigo.replace(/[\s-]/g, '').toUpperCase();
    return createHash('sha256').update(normalizado).digest('hex');
  }
}
