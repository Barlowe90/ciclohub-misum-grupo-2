import { DatoObligatorioError, PeriodoInvalidoError } from '@app/shared-kernel';
import { Bicicleta, DarDeAltaBicicletaDatos } from './bicicleta';
import { BicicletaDadaDeAlta } from './bicicleta.events';
import { EstadoBicicleta } from './estado-bicicleta';

describe('Bicicleta', () => {
  const fechaAlta = new Date('2026-12-28T10:00:00.000Z');

  const datosValidos: DarDeAltaBicicletaDatos = {
    id: 'bicicleta-1',
    gestorId: 'gestor-1',
    codigo: 'BICI-001',
    modelo: 'Bicicleta urbana',
    estacionId: 'estacion-1',
  };

  const crearBicicleta = (): Bicicleta => {
    const resultado = Bicicleta.darDeAlta(datosValidos, fechaAlta);

    if (resultado.isLeft()) {
      throw resultado.value;
    }

    return resultado.value;
  };

  describe('alta válida', () => {
    it('registra los datos y deja la bicicleta disponible', () => {
      const bicicleta = crearBicicleta();

      expect(bicicleta.id).toBe('bicicleta-1');
      expect(bicicleta.gestorId).toBe('gestor-1');
      expect(bicicleta.codigo).toBe('BICI-001');
      expect(bicicleta.modelo).toBe('Bicicleta urbana');
      expect(bicicleta.fechaAlta).toEqual(fechaAlta);
      expect(bicicleta.estado).toBe(EstadoBicicleta.DISPONIBLE);
      expect(bicicleta.fechaBaja).toBeUndefined();
      expect(bicicleta.motivoBaja).toBeUndefined();
    });

    it('registra una estancia inicial abierta en la estación', () => {
      const bicicleta = crearBicicleta();

      expect(bicicleta.estacionActualId).toBe('estacion-1');
      expect(bicicleta.estancias).toHaveLength(1);

      const estancia = bicicleta.estancias[0];

      expect(estancia.estacionId).toBe('estacion-1');
      expect(estancia.periodo.inicio).toEqual(fechaAlta);
      expect(estancia.periodo.fin).toBeUndefined();
      expect(estancia.estaAbierta()).toBe(true);
    });

    it('genera el evento de alta con los datos correctos', () => {
      const bicicleta = crearBicicleta();

      const eventos = bicicleta.extraerEventos();

      expect(eventos).toHaveLength(1);
      expect(eventos[0]).toBeInstanceOf(BicicletaDadaDeAlta);

      expect(eventos[0]).toMatchObject({
        nombre: 'flota.bicicleta.dada-de-alta',
        agregadoId: 'bicicleta-1',
        gestorId: 'gestor-1',
        estacionId: 'estacion-1',
        ocurridoEn: fechaAlta,
      });
    });
  });

  describe('alta inválida', () => {
    const campos: (keyof DarDeAltaBicicletaDatos)[] = [
      'id',
      'gestorId',
      'codigo',
      'modelo',
      'estacionId',
    ];

    describe.each(campos)('campo obligatorio: %s', (campo) => {
      it.each([undefined, null, '', '   ', 123])('rechaza el valor inválido %p', (valor) => {
        const datos = {
          ...datosValidos,
          [campo]: valor,
        } as DarDeAltaBicicletaDatos;

        const resultado = Bicicleta.darDeAlta(datos, fechaAlta);

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
        expect(resultado.value).toEqual(new DatoObligatorioError(campo));
      });
    });

    it('rechaza el alta con una fecha inválida', () => {
      const resultado = Bicicleta.darDeAlta(datosValidos, new Date(NaN));

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(PeriodoInvalidoError);
    });
  });
});
