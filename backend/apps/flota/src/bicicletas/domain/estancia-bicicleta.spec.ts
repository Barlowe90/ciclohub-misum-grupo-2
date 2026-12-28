import { DatoObligatorioError, PeriodoInvalidoError } from '@app/shared-kernel';
import { EstanciaBicicleta } from './estancia-bicicleta';

describe('EstanciaBicicleta', () => {
  const inicio = new Date('2026-12-28T10:00:00.000Z');

  const crearEstancia = (estacionId: string, fecha: Date): EstanciaBicicleta => {
    const resultado = EstanciaBicicleta.iniciar(estacionId, fecha);

    if (resultado.isLeft()) {
      throw resultado.value;
    }

    return resultado.value;
  };

  describe('iniciar estancia', () => {
    it('crea una estancia abierta con la estación y fecha indicadas', () => {
      const estancia = crearEstancia('estacion-1', inicio);

      expect(estancia.estacionId).toBe('estacion-1');
      expect(estancia.periodo.inicio).toEqual(inicio);
      expect(estancia.periodo.fin).toBeUndefined();
      expect(estancia.estaAbierta()).toBe(true);
    });

    it.each([undefined, null, '', '   ', 123])(
      'rechaza una estación con identificador inválido: %p',
      (estacionId) => {
        const resultado = EstanciaBicicleta.iniciar(estacionId as unknown as string, inicio);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
      },
    );

    it.each([new Date(NaN), undefined, null, '2026-12-28'])(
      'rechaza una fecha de inicio inválida: %p',
      (fecha) => {
        const resultado = EstanciaBicicleta.iniciar('estacion-1', fecha as unknown as Date);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(PeriodoInvalidoError);
      },
    );
  });

  describe('comparación de estancias', () => {
    it('considera iguales dos estancias con la misma estación y fecha', () => {
      const primera = crearEstancia('estacion-1', inicio);
      const segunda = crearEstancia('estacion-1', new Date(inicio.getTime()));

      expect(primera.equals(segunda)).toBe(true);
    });

    it('considera diferentes dos estancias en distintas estaciones', () => {
      const primera = crearEstancia('estacion-1', inicio);
      const segunda = crearEstancia('estacion-2', inicio);

      expect(primera.equals(segunda)).toBe(false);
    });

    it('considera diferentes dos estancias con distinta fecha de inicio', () => {
      const primera = crearEstancia('estacion-1', inicio);
      const segunda = crearEstancia('estacion-1', new Date(inicio.getTime() + 1));

      expect(primera.equals(segunda)).toBe(false);
    });
  });
});
