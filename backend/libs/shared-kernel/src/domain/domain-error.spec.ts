import { DatoObligatorioError, TransicionInvalidaError } from './validation-errors';
import { textoObligatorio } from './validations';

describe('Errores de dominio', () => {
  it('TransicionInvalidaError muestra la operación rechazada y usa su propio nombre', () => {
    const error = new TransicionInvalidaError('Bicicleta', 'BAJA', 'reservar');
    expect(error.message).toBe('Bicicleta: no se puede reservar en estado BAJA');
    expect(error.name).toBe('TransicionInvalidaError');
  });

  it('textoObligatorio recorta espacios y rechaza textos vacíos', () => {
    expect(textoObligatorio('  emi ', 'campo')).toBe('emi');
    expect(() => textoObligatorio('   ', 'campo')).toThrow(DatoObligatorioError);
    expect(() => textoObligatorio(undefined, 'campo')).toThrow(DatoObligatorioError);
  });
});
