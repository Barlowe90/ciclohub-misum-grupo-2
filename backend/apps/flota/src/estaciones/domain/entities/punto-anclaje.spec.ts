import { TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoAnclaje } from '../enums/estado-anclaje';
import { AnclajeOcupadoError } from '../errors/estacion.errors';
import { PuntoAnclaje } from './punto-anclaje';

describe('PuntoAnclaje', () => {
  it('crea un punto de anclaje habilitado y libre', () => {
    const punto = PuntoAnclaje.crear('anclaje-1', 1);

    expect(punto.id).toBe('anclaje-1');
    expect(punto.numero).toBe(1);
    expect(punto.estado).toBe(EstadoAnclaje.HABILITADO);
    expect(punto.bicicletaId).toBeUndefined();
    expect(punto.estaLibre()).toBe(true);
    expect(punto.estaOcupado()).toBe(false);
  });

  describe('ocupar anclaje', () => {
    it('permite ocupar un anclaje libre y registra la bicicleta', () => {
      const punto = PuntoAnclaje.crear('anclaje-1', 1);

      const resultado = punto.ocupar('bicicleta-1');

      expect(resultado.isRight()).toBe(true);
      expect(punto.bicicletaId).toBe('bicicleta-1');
      expect(punto.estaOcupado()).toBe(true);
      expect(punto.estaLibre()).toBe(false);
    });

    it.each(['bicicleta-1', 'bicicleta-2'])(
      'rechaza ocupar un anclaje ya ocupado con %s',
      (bicicletaId) => {
        const punto = PuntoAnclaje.reconstruir({
          id: 'anclaje-1',
          numero: 1,
          estado: EstadoAnclaje.HABILITADO,
          bicicletaId: 'bicicleta-1',
        });

        const resultado = punto.ocupar(bicicletaId);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(AnclajeOcupadoError);
        expect(punto.bicicletaId).toBe('bicicleta-1');
        expect(punto.estaOcupado()).toBe(true);
        expect(punto.estaLibre()).toBe(false);
      },
    );

    it('rechaza ocupar un anclaje inhabilitado aunque esté vacío', () => {
      const punto = PuntoAnclaje.reconstruir({
        id: 'anclaje-1',
        numero: 1,
        estado: EstadoAnclaje.INHABILITADO,
      });

      const resultado = punto.ocupar('bicicleta-1');

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(TransicionInvalidaError);
      expect(punto.bicicletaId).toBeUndefined();
      expect(punto.estaOcupado()).toBe(false);
      expect(punto.estaLibre()).toBe(false);
      expect(punto.estado).toBe(EstadoAnclaje.INHABILITADO);
    });

    it('conserva la bicicleta de un anclaje inhabilitado y ocupado', () => {
      const punto = PuntoAnclaje.reconstruir({
        id: 'anclaje-1',
        numero: 1,
        estado: EstadoAnclaje.INHABILITADO,
        bicicletaId: 'bicicleta-1',
      });

      const resultado = punto.ocupar('bicicleta-2');

      expect(resultado.isLeft()).toBe(true);
      expect(punto.bicicletaId).toBe('bicicleta-1');
      expect(punto.estaOcupado()).toBe(true);
      expect(punto.estaLibre()).toBe(false);
      expect(punto.estado).toBe(EstadoAnclaje.INHABILITADO);
    });
  });
});
