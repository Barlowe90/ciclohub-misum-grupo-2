import { inicioDeLaSemana, inicioDelDia } from './calendario';

describe('calendario', () => {
  const lunes = new Date(2026, 11, 28);

  it('el día empieza a las 00:00', () => {
    expect(inicioDelDia(new Date(2026, 11, 29, 11, 30))).toEqual(new Date(2026, 11, 29));
  });

  it('el lunes es el primer día de la semana', () => {
    expect(inicioDeLaSemana(new Date(2026, 11, 28, 11, 30))).toEqual(lunes);
  });

  it('el domingo es el último día de la semana', () => {
    expect(inicioDeLaSemana(new Date(2027, 0, 3, 11, 30))).toEqual(lunes);
  });
});
