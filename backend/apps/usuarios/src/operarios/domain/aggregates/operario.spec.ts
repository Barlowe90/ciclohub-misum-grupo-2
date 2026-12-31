import { DatoObligatorioError } from '@app/shared-kernel';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { NombreDemasiadoLargoError } from '../errors/operario.errors';
import { Operario } from './operario';

describe('Operario', () => {
  const ahora = new Date('2026-12-30T10:00:00Z');
  const datos = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    gestorId: '550e8400-e29b-41d4-a716-446655440002',
    nombre: 'Luis Pérez Gil',
    email: 'luis@example.com',
    passwordHash: 'hash-de-prueba',
  };

  it('crea un operario con los datos válidos y lo asocia a su gestor', () => {
    const resultado = Operario.darDeAlta(datos, ahora);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      id: datos.id,
      gestorId: datos.gestorId,
      nombre: datos.nombre,
      email: { valor: datos.email },
      fechaAlta: ahora,
      passwordHash: datos.passwordHash,
    });
  });

  it.each(['', '   '])('rechaza un nombre vacío o en blanco (%j)', (nombre) => {
    const resultado = Operario.darDeAlta({ ...datos, nombre }, ahora);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(DatoObligatorioError);
  });

  it('acepta un nombre de 150 caracteres', () => {
    const nombre = 'a'.repeat(150);
    const resultado = Operario.darDeAlta({ ...datos, nombre }, ahora);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({ nombre });
  });

  it('rechaza un nombre de 151 caracteres', () => {
    const resultado = Operario.darDeAlta({ ...datos, nombre: 'a'.repeat(151) }, ahora);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(NombreDemasiadoLargoError);
  });

  it('rechaza un email con formato inválido', () => {
    const resultado = Operario.darDeAlta({ ...datos, email: 'email-invalido' }, ahora);

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(EmailInvalidoError);
  });

  it('asigna el estado ACTIVO y el rol OPERARIO al dar de alta', () => {
    const resultado = Operario.darDeAlta(datos, ahora);

    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toMatchObject({
      estado: EstadoUsuario.ACTIVO,
      rol: 'OPERARIO',
    });
  });
});
