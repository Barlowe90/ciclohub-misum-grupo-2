import { PoliticaUso, PoliticaUsoInvalidaError } from './politica-uso';

describe('PoliticaUso', () => {
  const datos = {
    limiteDiarioMin: 60,
    limiteSemanalMin: 180,
    maxReservaMin: 30,
  };

  it.each([1, 2])('acepta límites positivos de %s minutos', (valor) => {
    const politica = PoliticaUso.crear({
      limiteDiarioMin: valor,
      limiteSemanalMin: valor,
      maxReservaMin: valor,
    });

    expect(politica).toMatchObject({
      limiteDiarioMin: valor,
      limiteSemanalMin: valor,
      maxReservaMin: valor,
    });
  });

  it.each([
    { campo: 'limiteDiarioMin', valor: 0 },
    { campo: 'limiteSemanalMin', valor: 0 },
    { campo: 'maxReservaMin', valor: 0 },
    { campo: 'limiteDiarioMin', valor: -1 },
    { campo: 'maxReservaMin', valor: 1.5 },
  ])('rechaza $campo con valor $valor', ({ campo, valor }) => {
    expect(() => PoliticaUso.crear({ ...datos, [campo]: valor })).toThrow(PoliticaUsoInvalidaError);
  });

  it('rechaza un límite semanal inferior al diario', () => {
    expect(() => PoliticaUso.crear({ ...datos, limiteSemanalMin: 59 })).toThrow(
      PoliticaUsoInvalidaError,
    );
  });

  it.each([60, 61])('acepta un límite semanal de %s minutos', (valor) => {
    const politica = PoliticaUso.crear({
      ...datos,
      limiteSemanalMin: valor,
    });

    expect(politica.limiteSemanalMin).toBe(valor);
  });

  it('considera iguales dos políticas con los mismos valores', () => {
    const primera = PoliticaUso.crear(datos);
    const segunda = PoliticaUso.crear(datos);

    expect(primera.equals(segunda)).toBe(true);
  });

  it.each([
    { campo: 'limiteDiarioMin', valor: 61 },
    { campo: 'limiteSemanalMin', valor: 181 },
    { campo: 'maxReservaMin', valor: 31 },
  ])('considera diferentes las políticas si cambia $campo', ({ campo, valor }) => {
    const primera = PoliticaUso.crear(datos);
    const segunda = PoliticaUso.crear({ ...datos, [campo]: valor });

    expect(primera.equals(segunda)).toBe(false);
  });
});
