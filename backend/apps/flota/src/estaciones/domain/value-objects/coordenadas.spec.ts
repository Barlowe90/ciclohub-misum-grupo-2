import { CoordenadasInvalidasError } from '../errors/estacion.errors';
import { Coordenadas } from './coordenadas';

describe('Coordenadas', () => {
  it.each([
    [37.9834, -1.1299],
    [90, 180],
    [-90, -180],
    [0, 0],
  ])('acepta la posición (%d, %d)', (lat, lon) => {
    const resultado = Coordenadas.crear(lat, lon);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ lat, lon });
  });

  it.each([
    [90.0001, 0],
    [-90.0001, 0],
    [0, 180.0001],
    [0, -180.0001],
    [NaN, 0],
    [0, Infinity],
  ])('rechaza la posición (%d, %d)', (lat, lon) => {
    const resultado = Coordenadas.crear(lat, lon);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(CoordenadasInvalidasError);
  });

  it('compara por valor', () => {
    const posicion = Coordenadas.reconstruir(37, -1);

    expect(posicion.equals(Coordenadas.reconstruir(37, -1))).toBe(true);
    expect(posicion.equals(Coordenadas.reconstruir(38, -1))).toBe(false);
    expect(posicion.equals(Coordenadas.reconstruir(37, -2))).toBe(false);
  });
});
