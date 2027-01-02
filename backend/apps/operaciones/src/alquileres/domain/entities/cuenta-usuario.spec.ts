import {
  AlquilerActivoError,
  LimiteUsoSuperadoError,
  UsuarioBloqueadoError,
} from '../errors/alquiler.errors';
import { CuentaUsuario, CuentaUsuarioProps } from './cuenta-usuario';

const LIMITES = { limiteDiarioMin: 60, limiteSemanalMin: 180 };

const cuentaCon = (datos: Partial<CuentaUsuarioProps> = {}): CuentaUsuario =>
  CuentaUsuario.reconstruir({
    usuarioId: 'usuario-1',
    bloqueado: false,
    usoDiarioMin: 0,
    usoSemanalMin: 0,
    ...datos,
  });

describe('CuentaUsuario', () => {
  it('permite alquilar si no está bloqueado, no tiene alquiler y no ha usado minutos', () => {
    expect(cuentaCon().comprobarNuevoAlquiler(LIMITES).isRight()).toBe(true);
  });

  it('rechaza a un usuario bloqueado', () => {
    const resultado = cuentaCon({ bloqueado: true }).comprobarNuevoAlquiler(LIMITES);

    expect(resultado.value).toEqual(new UsuarioBloqueadoError());
  });

  it('rechaza a un usuario con un alquiler activo', () => {
    const cuenta = cuentaCon({ alquilerActivoId: 'alquiler-1' });

    expect(cuenta.comprobarNuevoAlquiler(LIMITES).value).toEqual(new AlquilerActivoError());
  });

  it('permite alquilar si queda un minuto del límite diario', () => {
    const cuenta = cuentaCon({ usoDiarioMin: 59, usoSemanalMin: 59 });

    expect(cuenta.comprobarNuevoAlquiler(LIMITES).isRight()).toBe(true);
  });

  it('rechaza con 60 minutos usados de un límite diario de 60', () => {
    const cuenta = cuentaCon({ usoDiarioMin: 60, usoSemanalMin: 60 });

    expect(cuenta.comprobarNuevoAlquiler(LIMITES).value).toEqual(
      new LimiteUsoSuperadoError('diario'),
    );
  });

  it('permite alquilar si queda un minuto del límite semanal', () => {
    const cuenta = cuentaCon({ usoSemanalMin: 179 });

    expect(cuenta.comprobarNuevoAlquiler(LIMITES).isRight()).toBe(true);
  });

  it('rechaza con 180 minutos usados de un límite semanal de 180', () => {
    const cuenta = cuentaCon({ usoSemanalMin: 180 });

    expect(cuenta.comprobarNuevoAlquiler(LIMITES).value).toEqual(
      new LimiteUsoSuperadoError('semanal'),
    );
  });
});
