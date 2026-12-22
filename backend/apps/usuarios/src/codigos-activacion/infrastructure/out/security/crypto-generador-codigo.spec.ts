import { ALFABETO_CODIGO, CryptoGeneradorCodigo } from './crypto-generador-codigo';

describe('CryptoGeneradorCodigo', () => {
  const generador = new CryptoGeneradorCodigo();

  it('genera tres grupos de cuatro caracteres del alfabeto de Crockford', () => {
    const formato = new RegExp(
      `^[${ALFABETO_CODIGO}]{4}-[${ALFABETO_CODIGO}]{4}-[${ALFABETO_CODIGO}]{4}$`,
    );
    for (let i = 0; i < 100; i += 1) {
      expect(generador.generar()).toMatch(formato);
    }
  });

  it('no repite códigos en mil generaciones', () => {
    const codigos = new Set(Array.from({ length: 1000 }, () => generador.generar()));
    expect(codigos.size).toBe(1000);
  });
});
