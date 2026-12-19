import { Periodo } from './periodo';
import { PeriodoInvalidoError } from './periodo.errors';

const t = (hhmm: string): Date => new Date(`2026-12-16T${hhmm}:00Z`);

describe('Periodo', () => {
  describe('creación', () => {
    it('crea un periodo abierto sin fin', () => {
      const periodo = Periodo.abierto(t('10:00'));
      expect(periodo.estaAbierto()).toBe(true);
      expect(periodo.fin).toBeUndefined();
    });

    it('crea un periodo cerrado con fin igual o posterior al inicio', () => {
      expect(Periodo.cerrado(t('10:00'), t('10:00')).estaAbierto()).toBe(false);
      expect(Periodo.cerrado(t('10:00'), t('11:00')).fin).toEqual(t('11:00'));
    });

    it('rechaza un fin anterior al inicio', () => {
      expect(() => Periodo.cerrado(t('11:00'), t('10:00'))).toThrow(PeriodoInvalidoError);
    });

    it('rechaza fechas no válidas', () => {
      expect(() => Periodo.abierto(new Date('no-es-fecha'))).toThrow(PeriodoInvalidoError);
    });

    it('no se ve afectado si se modifica la fecha original', () => {
      const inicio = t('10:00');
      const periodo = Periodo.abierto(inicio);
      inicio.setUTCHours(20);
      expect(periodo.inicio).toEqual(t('10:00'));
    });
  });

  describe('cerrar', () => {
    it('devuelve un periodo nuevo y deja el original abierto', () => {
      const abierto = Periodo.abierto(t('10:00'));
      const cerrado = abierto.cerrar(t('10:30'));
      expect(abierto.estaAbierto()).toBe(true);
      expect(cerrado.fin).toEqual(t('10:30'));
    });

    it('no permite cerrar un periodo ya cerrado', () => {
      expect(() => Periodo.cerrado(t('10:00'), t('11:00')).cerrar(t('12:00'))).toThrow(
        PeriodoInvalidoError,
      );
    });
  });

  describe('contiene', () => {
    const periodo = Periodo.cerrado(t('10:00'), t('11:00'));

    it.each([
      ['09:59', false],
      ['10:00', true],
      ['10:30', true],
      ['11:00', true],
      ['11:01', false],
    ])('a las %s devuelve %s', (hora, esperado) => {
      expect(periodo.contiene(t(hora))).toBe(esperado);
    });

    it('un periodo abierto contiene cualquier instante posterior al inicio', () => {
      expect(Periodo.abierto(t('10:00')).contiene(t('23:59'))).toBe(true);
    });
  });

  describe('duracion', () => {
    it('mide un periodo cerrado', () => {
      const periodo = Periodo.cerrado(t('10:00'), t('10:45'));
      expect(periodo.duracion()).toBe(45 * 60000);
      expect(periodo.duracionEnMinutos()).toBe(45);
    });

    it('mide un periodo abierto hasta ahora y redondea los minutos hacia arriba', () => {
      const periodo = Periodo.abierto(t('10:00'));
      expect(periodo.duracionEnMinutos(new Date('2026-12-16T10:10:01Z'))).toBe(11);
    });
  });

  describe('solapa', () => {
    it('detecta periodos que comparten tiempo', () => {
      const a = Periodo.cerrado(t('10:00'), t('11:00'));
      expect(a.solapa(Periodo.cerrado(t('10:30'), t('12:00')))).toBe(true);
      expect(a.solapa(Periodo.abierto(t('09:00')))).toBe(true);
    });

    it('no considera solapados periodos contiguos o separados', () => {
      const a = Periodo.cerrado(t('10:00'), t('11:00'));
      expect(a.solapa(Periodo.cerrado(t('11:00'), t('12:00')))).toBe(false);
      expect(a.solapa(Periodo.cerrado(t('12:00'), t('13:00')))).toBe(false);
    });
  });

  it('equals compara por valor', () => {
    expect(
      Periodo.cerrado(t('10:00'), t('11:00')).equals(Periodo.cerrado(t('10:00'), t('11:00'))),
    ).toBe(true);
    expect(Periodo.abierto(t('10:00')).equals(Periodo.cerrado(t('10:00'), t('11:00')))).toBe(false);
  });
});
