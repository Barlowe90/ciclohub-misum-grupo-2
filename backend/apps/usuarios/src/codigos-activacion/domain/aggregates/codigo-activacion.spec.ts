import { PeriodoInvalidoError, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoCodigo } from '../enums/estado-codigo';
import {
  CodigoAunValidoError,
  CodigoFueraDeValidezError,
} from '../errors/codigo-activacion.errors';
import { CodigoActivacion } from './codigo-activacion';
import { Email } from '../../../shared/domain/value-objects/email';

const t = (dia: number): Date => new Date(Date.UTC(2026, 11, dia, 10));
const EMAIL = Email.crear('ana@ejemplo.com');

const emitido = (): CodigoActivacion =>
  CodigoActivacion.emitir(
    { id: 'cod-1', gestorId: 'gestor-1', email: EMAIL, codigoHash: 'hash-abc', validoHasta: t(15) },
    t(1),
  );

describe('CodigoActivacion', () => {
  it('se emite válido hasta la fecha indicada', () => {
    const codigo = emitido();
    expect(codigo.estado).toBe(EstadoCodigo.EMITIDO);
    expect(codigo.puedeCanjearse(t(10))).toBe(true);
    expect(codigo.puedeCanjearse(t(16))).toBe(false);
    expect(codigo.email).toBe(EMAIL);
  });

  it('rechaza una validez que termina antes de emitirse', () => {
    expect(() =>
      CodigoActivacion.emitir(
        { id: 'c', gestorId: 'g', email: EMAIL, codigoHash: 'h', validoHasta: t(1) },
        t(2),
      ),
    ).toThrow(PeriodoInvalidoError);
  });

  it('se canjea una sola vez', () => {
    const codigo = emitido();
    codigo.canjear('cli-1', t(5));

    expect(codigo.estado).toBe(EstadoCodigo.USADO);
    expect(codigo.usadoPor).toBe('cli-1');
    expect(codigo.puedeCanjearse(t(6))).toBe(false);
    expect(() => codigo.canjear('cli-2', t(6))).toThrow(TransicionInvalidaError);
  });

  it('no se canjea fuera de su validez', () => {
    expect(() => emitido().canjear('cli-1', t(20))).toThrow(CodigoFueraDeValidezError);
  });

  it('un código revocado no se puede canjear', () => {
    const codigo = emitido();
    codigo.revocar(t(2));
    expect(codigo.estado).toBe(EstadoCodigo.REVOCADO);
    expect(() => codigo.canjear('cli-1', t(3))).toThrow(TransicionInvalidaError);
  });

  it('expira solo cuando ha pasado su validez', () => {
    const codigo = emitido();
    expect(() => codigo.expirar(t(10))).toThrow(CodigoAunValidoError);
    codigo.expirar(t(16));
    expect(codigo.estado).toBe(EstadoCodigo.EXPIRADO);
  });

  it('registra los eventos de emitir y canjear', () => {
    const codigo = emitido();
    codigo.canjear('cli-1', t(5));

    expect(codigo.extraerEventos()).toEqual([
      {
        nombre: 'usuarios.codigo-activacion.emitido',
        agregadoId: 'cod-1',
        ocurridoEn: t(1),
        gestorId: 'gestor-1',
        validoHasta: t(15),
      },
      {
        nombre: 'usuarios.codigo-activacion.canjeado',
        agregadoId: 'cod-1',
        ocurridoEn: t(5),
        clienteId: 'cli-1',
      },
    ]);
  });

  it('registra el evento de revocar', () => {
    const codigo = emitido();
    codigo.revocar(t(2));

    expect(codigo.extraerEventos()).toContainEqual({
      nombre: 'usuarios.codigo-activacion.revocado',
      agregadoId: 'cod-1',
      ocurridoEn: t(2),
    });
  });
});
