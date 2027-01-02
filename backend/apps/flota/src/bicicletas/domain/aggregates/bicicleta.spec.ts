import { Periodo, PeriodoInvalidoError } from '@app/shared-kernel';
import { Bicicleta, DarDeAltaBicicletaDatos } from './bicicleta';
import { BicicletaNoDisponibleError } from '../errors/bicicleta.errors';
import { BicicletaAlquilada, BicicletaDadaDeAlta } from '../events/bicicleta.events';
import { EstadoBicicleta } from '../enums/estado-bicicleta';
import { EstanciaBicicleta } from '../value-objects/estancia-bicicleta';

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

  describe('alquilar', () => {
    const ahora = new Date('2026-12-30T10:00:00.000Z');

    it('deja la bicicleta alquilada y termina su estancia en la estación', () => {
      const bicicleta = crearBicicleta();
      bicicleta.extraerEventos();

      const resultado = bicicleta.alquilar('alquiler-1', ahora);

      expect(resultado.isRight()).toBe(true);
      expect(bicicleta.estado).toBe(EstadoBicicleta.ALQUILADA);
      expect(bicicleta.alquilerId).toBe('alquiler-1');
      expect(bicicleta.estacionActualId).toBeUndefined();
      expect(bicicleta.estancias[0].periodo.fin).toEqual(ahora);
      expect(bicicleta.extraerEventos()).toEqual([
        new BicicletaAlquilada('bicicleta-1', ahora, 'alquiler-1'),
      ]);
    });

    const reconstruir = (estado: EstadoBicicleta, estancias: EstanciaBicicleta[]): Bicicleta =>
      Bicicleta.reconstruir({
        id: 'bicicleta-1',
        gestorId: 'gestor-1',
        codigo: 'BICI-001',
        modelo: 'Bici CLeta',
        fechaAlta,
        estado,
        estancias,
      });

    it('rechaza una bicicleta que no está disponible', () => {
      const estancia = EstanciaBicicleta.reconstruir('estacion-1', Periodo.abierto(fechaAlta));
      const bicicleta = reconstruir(EstadoBicicleta.AVERIADA, [estancia]);

      const resultado = bicicleta.alquilar('alquiler-1', ahora);

      expect(resultado.value).toBeInstanceOf(BicicletaNoDisponibleError);
      expect(bicicleta.estado).toBe(EstadoBicicleta.AVERIADA);
      expect(bicicleta.extraerEventos()).toHaveLength(0);
    });

    it('rechaza una bicicleta disponible que no está en una estación', () => {
      const bicicleta = reconstruir(EstadoBicicleta.DISPONIBLE, []);

      const resultado = bicicleta.alquilar('alquiler-1', ahora);

      expect(resultado.value).toBeInstanceOf(BicicletaNoDisponibleError);
      expect(bicicleta.estado).toBe(EstadoBicicleta.DISPONIBLE);
      expect(bicicleta.extraerEventos()).toHaveLength(0);
    });

    it('vuelve a avisar si se repite la solicitud del mismo alquiler', () => {
      const bicicleta = crearBicicleta();
      bicicleta.alquilar('alquiler-1', ahora);
      bicicleta.extraerEventos();

      const resultado = bicicleta.alquilar('alquiler-1', ahora);

      expect(resultado.isRight()).toBe(true);
      expect(bicicleta.extraerEventos()).toHaveLength(1);
    });
  });
});
