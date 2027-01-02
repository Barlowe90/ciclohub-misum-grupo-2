import { PeriodoInvalidoError } from '@app/shared-kernel';
import { Bicicleta, DarDeAltaBicicletaDatos } from './bicicleta';
import { BicicletaDadaDeAlta } from '../events/bicicleta.events';
import { EstadoBicicleta } from '../enums/estado-bicicleta';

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
    it('rechaza el alta con una fecha inválida', () => {
      const resultado = Bicicleta.darDeAlta(datosValidos, new Date(NaN));

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(PeriodoInvalidoError);
    });
  });

  describe('Baja de bicicleta (SCRUM-16)', () => {
    const fechaBaja = new Date('2026-12-31T10:00:00Z');
    const motivo = 'Cuadro dañado';

    it('da de baja una bicicleta y registra la fecha y el motivo', () => {
      const bicicleta = crearBicicleta();

      const resultado = bicicleta.darDeBaja(motivo, fechaBaja);

      expect(resultado.isRight()).toBe(true);
      expect(bicicleta.estado).toBe(EstadoBicicleta.BAJA);
      expect(bicicleta.fechaBaja).toEqual(fechaBaja);
      expect(bicicleta.motivoBaja).toBe(motivo);
    });

    it.each(['', '   '])('rechaza la baja con motivo inválido: "%s"', (motivoInvalido) => {
      const bicicleta = crearBicicleta();

      const resultado = bicicleta.darDeBaja(motivoInvalido, fechaBaja);

      expect(resultado.isLeft()).toBe(true);
      expect(bicicleta.estado).toBe('DISPONIBLE');
      expect(bicicleta.fechaBaja).toBeUndefined();
      expect(bicicleta.motivoBaja).toBeUndefined();
    });

    it('rechaza una segunda baja y conserva los datos originales', () => {
      const bicicleta = crearBicicleta();

      const primeraBaja = bicicleta.darDeBaja(motivo, fechaBaja);

      expect(primeraBaja.isRight()).toBe(true);

      const segundaBaja = bicicleta.darDeBaja('Otro motivo', new Date('2026-12-31T12:00:00Z'));

      expect(segundaBaja.isLeft()).toBe(true);
      expect(bicicleta.estado).toBe(EstadoBicicleta.BAJA);
      expect(bicicleta.fechaBaja).toEqual(fechaBaja);
      expect(bicicleta.motivoBaja).toBe(motivo);
    });
  });
});
