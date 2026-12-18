import { scryptSync } from 'node:crypto';
import { ScryptPasswordHasher } from './scrypt-password-hasher';

const PASSWORD = 'contrasena-segura';
const SAL = '00112233445566778899aabbccddeeff';

/** Hash con el formato que genera el script de alta del equipo: `salHex:claveHex`. */
const HASH = `${SAL}:${scryptSync(PASSWORD, Buffer.from(SAL, 'hex'), 64).toString('hex')}`;

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('acepta la contraseña correcta', async () => {
    await expect(hasher.verificar(PASSWORD, HASH)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    await expect(hasher.verificar('otra-contrasena', HASH)).resolves.toBe(false);
  });

  it('rechaza un hash sin el formato sal:clave', async () => {
    await expect(hasher.verificar(PASSWORD, 'hash-sin-formato')).resolves.toBe(false);
  });
});
