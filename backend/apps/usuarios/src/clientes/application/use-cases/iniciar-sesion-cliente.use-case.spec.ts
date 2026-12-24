import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { CredencialesInvalidasError } from '../../../shared/domain/errors/credenciales-invalidas.error';
import { Email } from '../../../shared/domain/value-objects/email';
import { Cliente } from '../../domain/aggregates/cliente';
import { Idioma } from '../../domain/enums/idioma';
import { Telefono } from '../../domain/value-objects/telefono';
import { IniciarSesionClienteUseCase } from './iniciar-sesion-cliente.use-case';

const EMAIL = 'ana@example.com';
const PASSWORD = 'contrasena-segura';

const crearCliente = (estado: EstadoUsuario) =>
  Cliente.reconstruir({
    id: 'cliente-1',
    gestorId: 'gestor-1',
    email: Email.crear(EMAIL),
    passwordHash: 'hash-guardado',
    nombre: 'Ana',
    apellidos: 'García López',
    telefono: Telefono.crear('+34600111222'),
    fechaNacimiento: new Date('2000-05-01'),
    idioma: Idioma.ES,
    estado,
    fechaAlta: new Date('2026-12-23T10:00:00Z'),
  });

describe('IniciarSesionClienteUseCase', () => {
  let buscarPorEmail: jest.Mock;
  let verificar: jest.Mock;
  let emitir: jest.Mock;
  let casoDeUso: IniciarSesionClienteUseCase;

  beforeEach(() => {
    buscarPorEmail = jest.fn().mockResolvedValue(crearCliente(EstadoUsuario.ACTIVO));
    verificar = jest.fn().mockResolvedValue(true);
    emitir = jest.fn().mockResolvedValue('token');
    casoDeUso = new IniciarSesionClienteUseCase(
      { existeEmail: jest.fn(), buscarPorEmail },
      { hashear: jest.fn(), verificar },
      { emitir },
    );
  });

  it('devuelve un token con el id del cliente, el rol CLIENTE y su gestor', async () => {
    const sesion = await casoDeUso.ejecutar({ email: EMAIL, password: PASSWORD });

    expect(sesion).toEqual({ accessToken: 'token' });
    expect(emitir).toHaveBeenCalledWith({
      sub: 'cliente-1',
      rol: 'CLIENTE',
      gestorId: 'gestor-1',
    });
  });

  it('comprueba la contraseña con el hash guardado', async () => {
    await casoDeUso.ejecutar({ email: EMAIL, password: PASSWORD });

    expect(buscarPorEmail).toHaveBeenCalledWith(Email.crear(EMAIL));
    expect(verificar).toHaveBeenCalledWith(PASSWORD, 'hash-guardado');
  });

  it('rechaza un email que no está registrado', async () => {
    buscarPorEmail.mockResolvedValue(null);

    await expect(casoDeUso.ejecutar({ email: EMAIL, password: PASSWORD })).rejects.toThrow(
      CredencialesInvalidasError,
    );
    expect(emitir).not.toHaveBeenCalled();
  });

  it('rechaza una contraseña incorrecta', async () => {
    verificar.mockResolvedValue(false);

    await expect(casoDeUso.ejecutar({ email: EMAIL, password: 'otra' })).rejects.toThrow(
      CredencialesInvalidasError,
    );
    expect(emitir).not.toHaveBeenCalled();
  });

  it.each([EstadoUsuario.BAJA, EstadoUsuario.ANONIMIZADO])(
    'rechaza un cliente en estado %s',
    async (estado) => {
      buscarPorEmail.mockResolvedValue(crearCliente(estado));

      await expect(casoDeUso.ejecutar({ email: EMAIL, password: PASSWORD })).rejects.toThrow(
        CredencialesInvalidasError,
      );
      expect(emitir).not.toHaveBeenCalled();
    },
  );
});
