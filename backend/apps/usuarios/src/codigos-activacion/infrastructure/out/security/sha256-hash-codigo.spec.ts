import { Sha256HashCodigo } from './sha256-hash-codigo';

describe('Sha256HashCodigo', () => {
  const hash = new Sha256HashCodigo();

  it('devuelve 64 caracteres y siempre el mismo hash para el mismo código', () => {
    const resultado = hash.calcular('7K2M-QX9D-4HRT');
    expect(resultado).toMatch(/^[0-9a-f]{64}$/);
    expect(hash.calcular('7K2M-QX9D-4HRT')).toBe(resultado);
  });

  it('ignora guiones, espacios y mayúsculas', () => {
    expect(hash.calcular(' 7k2m qx9d-4hrt ')).toBe(hash.calcular('7K2M-QX9D-4HRT'));
  });

  it('da hashes distintos para códigos distintos y no contiene el código', () => {
    const resultado = hash.calcular('7K2M-QX9D-4HRT');
    expect(hash.calcular('7K2M-QX9D-4HRV')).not.toBe(resultado);
    expect(resultado).not.toContain('7K2M');
  });
});
