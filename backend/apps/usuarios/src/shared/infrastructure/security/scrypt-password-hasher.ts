import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { PasswordHasher } from '../../application/ports/password-hasher.port';

const scryptAsync = (password: string, sal: Buffer, longitud: number): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scrypt(password, sal, longitud, (error, clave) => (error ? reject(error) : resolve(clave)));
  });

/**
 * Genera y verifica hashes con scrypt (parámetros por defecto de Node).
 * Formato del hash: `salHex:claveHex`.
 */
@Injectable()
export class ScryptPasswordHasher extends PasswordHasher {
  async hashear(password: string): Promise<string> {
    const sal = randomBytes(16);
    const clave = await scryptAsync(password, sal, 64);
    return `${sal.toString('hex')}:${clave.toString('hex')}`;
  }

  async verificar(password: string, hash: string): Promise<boolean> {
    const [salHex, claveHex] = hash.split(':');
    if (!salHex || !claveHex) {
      return false;
    }
    const esperada = Buffer.from(claveHex, 'hex');
    const calculada = await scryptAsync(password, Buffer.from(salHex, 'hex'), esperada.length);
    return timingSafeEqual(esperada, calculada);
  }
}
