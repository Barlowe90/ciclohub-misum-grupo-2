import { ScryptPasswordHasher } from './scrypt-password-hasher';

const PASSWORD = 'contrasena-segura';

describe('ScryptPasswordHasher', () => {
  const hasher = new ScryptPasswordHasher();

  it('no guarda la contraseña en claro', async () => {
    const hash = await hasher.hashear(PASSWORD);

    expect(hash).not.toContain(PASSWORD);
  });

  it('genera hashes distintos para la misma contraseña', async () => {
    const primero = await hasher.hashear(PASSWORD);
    const segundo = await hasher.hashear(PASSWORD);

    expect(primero).not.toBe(segundo);
  });

  it('acepta la contraseña correcta', async () => {
    const hash = await hasher.hashear(PASSWORD);

    await expect(hasher.verificar(PASSWORD, hash)).resolves.toBe(true);
  });

  it('rechaza una contraseña incorrecta', async () => {
    const hash = await hasher.hashear(PASSWORD);

    await expect(hasher.verificar('otra-contrasena', hash)).resolves.toBe(false);
  });

  it('rechaza un hash sin el formato sal:clave', async () => {
    await expect(hasher.verificar(PASSWORD, 'hash-sin-formato')).resolves.toBe(false);
  });
});
