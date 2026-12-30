import { TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { Cliente } from '../../domain/aggregates/cliente';
import { Idioma } from '../../domain/enums/idioma';
import { ClienteNoEncontrado } from '../../domain/errors/cliente.errors';
import { ClienteRepository } from '../../domain/repositories/cliente.repository';
import { Telefono } from '../../domain/value-objects/telefono';
import { BajaClienteUseCase } from './baja-cliente.use-case';

const EMAIL = 'ana@example.com';
const GESTOR_ID = 'gestor-1';
const OTRO_GESTOR_ID = 'gestor-2';
const AHORA = new Date('2026-12-30T10:00:00Z');
const FECHA_ALTA = new Date('2026-12-23T10:00:00Z');
const FECHA_BAJA_ANTERIOR = new Date('2026-12-28T10:00:00Z');

const crearCliente = (estado = EstadoUsuario.ACTIVO) =>
  Cliente.reconstruir({
    id: 'cliente-1',
    gestorId: GESTOR_ID,
    email: Email.crear(EMAIL),
    passwordHash: 'hash-guardado',
    nombre: 'Ana',
    apellidos: 'García López',
    telefono: Telefono.crear('+34600111222'),
    fechaNacimiento: new Date('2000-05-01'),
    idioma: Idioma.ES,
    estado,
    fechaAlta: FECHA_ALTA,
    fechaBaja: estado === EstadoUsuario.BAJA ? FECHA_BAJA_ANTERIOR : undefined,
  });

describe('BajaClienteUseCase', () => {
  let repositorio: {
    existeEmail: jest.MockedFunction<ClienteRepository['existeEmail']>;
    buscarPorEmail: jest.MockedFunction<ClienteRepository['buscarPorEmail']>;
    buscarPorEmailYGestor: jest.MockedFunction<ClienteRepository['buscarPorEmailYGestor']>;
    actualizarBaja: jest.MockedFunction<ClienteRepository['actualizarBaja']>;
  };
  let casoDeUso: BajaClienteUseCase;
  let cliente: Cliente;

  beforeEach(() => {
    cliente = crearCliente();

    repositorio = {
      existeEmail: jest.fn(),
      buscarPorEmail: jest.fn(),
      buscarPorEmailYGestor: jest.fn(),
      actualizarBaja: jest.fn().mockResolvedValue(undefined),
    };

    repositorio.buscarPorEmailYGestor.mockImplementation((email, gestorId) =>
      Promise.resolve(
        email.equals(cliente.email) && gestorId === cliente.gestorId ? cliente : null,
      ),
    );

    casoDeUso = new BajaClienteUseCase(repositorio, {
      ahora: () => AHORA,
    });
  });

  it('da de baja a un cliente perteneciente al gestor', async () => {
    const respuesta = await casoDeUso.ejecutar({ clienteEmail: EMAIL }, GESTOR_ID);

    expect(repositorio.buscarPorEmailYGestor).toHaveBeenCalledWith(Email.crear(EMAIL), GESTOR_ID);

    expect(cliente.estado).toBe(EstadoUsuario.BAJA);
    expect(cliente.fechaBaja).toEqual(AHORA);
    expect(cliente.estaActivo()).toBe(false);

    expect(repositorio.actualizarBaja).toHaveBeenCalledTimes(1);
    expect(repositorio.actualizarBaja).toHaveBeenCalledWith(cliente);

    expect(respuesta.clienteEmail).toBe(EMAIL);
    expect(respuesta.mensaje).toMatch(/baja/i);
  });

  it('rechaza la baja de un cliente inexistente', async () => {
    await expect(
      casoDeUso.ejecutar({ clienteEmail: 'inexistente@example.com' }, GESTOR_ID),
    ).rejects.toThrow(ClienteNoEncontrado);

    expect(repositorio.actualizarBaja).not.toHaveBeenCalled();
  });

  it('impide dar de baja a un cliente perteneciente a otro gestor', async () => {
    await expect(casoDeUso.ejecutar({ clienteEmail: EMAIL }, OTRO_GESTOR_ID)).rejects.toThrow(
      ClienteNoEncontrado,
    );

    expect(repositorio.buscarPorEmailYGestor).toHaveBeenCalledWith(
      Email.crear(EMAIL),
      OTRO_GESTOR_ID,
    );

    expect(cliente.estado).toBe(EstadoUsuario.ACTIVO);
    expect(cliente.fechaBaja).toBeUndefined();
    expect(repositorio.actualizarBaja).not.toHaveBeenCalled();
  });

  it('rechaza la baja de un cliente previamente dado de baja', async () => {
    cliente = crearCliente(EstadoUsuario.BAJA);

    await expect(casoDeUso.ejecutar({ clienteEmail: EMAIL }, GESTOR_ID)).rejects.toThrow(
      TransicionInvalidaError,
    );

    expect(cliente.estado).toBe(EstadoUsuario.BAJA);
    expect(cliente.fechaBaja).toEqual(FECHA_BAJA_ANTERIOR);
    expect(repositorio.actualizarBaja).not.toHaveBeenCalled();
  });

  it('rechaza un email inválido sin acceder al repositorio', async () => {
    await expect(casoDeUso.ejecutar({ clienteEmail: 'email-invalido' }, GESTOR_ID)).rejects.toThrow(
      EmailInvalidoError,
    );

    expect(repositorio.buscarPorEmailYGestor).not.toHaveBeenCalled();
    expect(repositorio.actualizarBaja).not.toHaveBeenCalled();
  });

  it('no confirma la baja si falla la persistencia', async () => {
    const error = new Error('Error de persistencia');

    repositorio.actualizarBaja.mockRejectedValueOnce(error);

    await expect(casoDeUso.ejecutar({ clienteEmail: EMAIL }, GESTOR_ID)).rejects.toThrow(error);
  });
});
