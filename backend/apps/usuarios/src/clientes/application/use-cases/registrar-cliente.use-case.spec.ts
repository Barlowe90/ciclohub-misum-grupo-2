import { CodigoActivacion } from '../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../codigos-activacion/domain/enums/estado-codigo';
import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { Email } from '../../../shared/domain/value-objects/email';
import { Cliente } from '../../domain/aggregates/cliente';
import {
  CodigoActivacionInvalidoError,
  EmailYaRegistradoError,
  TelefonoInvalidoError,
} from '../../domain/errors/cliente.errors';
import { RegistrarClienteCommand } from '../commands/registrar-cliente.command';
import { RegistrarClienteUseCase } from './registrar-cliente.use-case';

describe('RegistrarClienteUseCase', () => {
  const AHORA = new Date('2026-12-23T10:00:00Z');
  const GESTOR_ID = 'gestor-1';
  const CODIGO = 'ABCD-EFGH-JKMN';

  let casoDeUso: RegistrarClienteUseCase;
  let codigo: CodigoActivacion;
  let command: RegistrarClienteCommand;

  let buscarPorHash: jest.Mock;
  let calcular: jest.Mock;
  let existeEmail: jest.Mock;
  let registrar: jest.Mock;
  let hashear: jest.Mock;

  beforeEach(() => {
    codigo = CodigoActivacion.emitir(
      {
        id: 'codigo-1',
        gestorId: GESTOR_ID,
        email: Email.crear('ana@ejemplo.com'),
        codigoHash: 'hash-codigo',
        validoHasta: new Date('2026-12-24T10:00:00Z'),
      },
      new Date('2026-12-22T10:00:00Z'),
    );

    command = {
      codigo: CODIGO,
      nombre: 'Ana',
      apellidos: 'García López',
      email: 'ana@example.com',
      password: 'contrasena-segura',
      telefono: '+34600111222',
      fechaNacimiento: new Date('2000-05-01'),
    };

    buscarPorHash = jest.fn().mockResolvedValue(codigo);
    calcular = jest.fn().mockReturnValue('hash-codigo');
    existeEmail = jest.fn().mockResolvedValue(false);
    registrar = jest.fn().mockResolvedValue(undefined);
    hashear = jest.fn().mockResolvedValue('hash-password');

    casoDeUso = new RegistrarClienteUseCase(
      {
        buscarPorId: jest.fn(),
        buscarPorHash,
        guardar: jest.fn(),
        anularAnteriores: jest.fn(),
        buscarPendientes: jest.fn(),
      },
      { calcular },
      {
        existeEmail,
        buscarPorEmail: jest.fn(),
        buscarPorEmailYGestor: jest.fn(),
        actualizarBaja: jest.fn(),
      },
      { registrar },
      { hashear, verificar: jest.fn() },
      { ahora: () => new Date(AHORA) },
    );
  });

  describe('Registro correcto', () => {
    it('devuelve los datos del cliente registrado', async () => {
      const resultado = await casoDeUso.ejecutar(command);

      expect(resultado.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(resultado.gestorId).toBe(GESTOR_ID);
      expect(resultado.email).toBe(command.email);
    });

    it('persiste el cliente activo junto con el código utilizado', async () => {
      const resultado = await casoDeUso.ejecutar(command);

      expect(registrar).toHaveBeenCalledTimes(1);

      const [clienteGuardado, codigoGuardado] = registrar.mock.calls[0] as [
        Cliente,
        CodigoActivacion,
      ];

      expect(clienteGuardado.id).toBe(resultado.id);
      expect(clienteGuardado.estado).toBe(EstadoUsuario.ACTIVO);
      expect(clienteGuardado.gestorId).toBe(GESTOR_ID);
      expect(clienteGuardado.email.valor).toBe(command.email);

      expect(codigoGuardado.estado).toBe(EstadoCodigo.USADO);
      expect(codigoGuardado.usadoPor).toBe(resultado.id);
    });

    it('guarda el hash de la contraseña', async () => {
      await casoDeUso.ejecutar(command);

      const [clienteGuardado] = registrar.mock.calls[0] as [Cliente];

      expect(hashear).toHaveBeenCalledWith(command.password);
      expect(clienteGuardado.passwordHash).toBe('hash-password');
    });

    it('busca el código de activación mediante su hash', async () => {
      await casoDeUso.ejecutar(command);

      expect(calcular).toHaveBeenCalledWith(CODIGO);
      expect(buscarPorHash).toHaveBeenCalledWith('hash-codigo');
    });
  });

  describe('Registro incorrecto', () => {
    it('rechaza un código inexistente', async () => {
      buscarPorHash.mockResolvedValue(null);

      await expect(casoDeUso.ejecutar(command)).rejects.toThrow(CodigoActivacionInvalidoError);

      expect(existeEmail).not.toHaveBeenCalled();
      expect(registrar).not.toHaveBeenCalled();
    });

    it('rechaza un código utilizado anteriormente', async () => {
      codigo.canjear('otro-cliente', AHORA);

      await expect(casoDeUso.ejecutar(command)).rejects.toThrow(CodigoActivacionInvalidoError);

      expect(registrar).not.toHaveBeenCalled();
    });

    it('rechaza un email ya registrado', async () => {
      existeEmail.mockResolvedValue(true);

      await expect(casoDeUso.ejecutar(command)).rejects.toThrow(EmailYaRegistradoError);

      expect(existeEmail).toHaveBeenCalledWith(Email.crear(command.email));

      expect(registrar).not.toHaveBeenCalled();
    });

    it('no persiste el registro si los datos personales son inválidos', async () => {
      command.telefono = '123';

      await expect(casoDeUso.ejecutar(command)).rejects.toThrow(TelefonoInvalidoError);

      expect(registrar).not.toHaveBeenCalled();
    });

    it('propaga un error producido durante la persistencia', async () => {
      registrar.mockRejectedValue(new Error('Error de persistencia'));

      await expect(casoDeUso.ejecutar(command)).rejects.toThrow('Error de persistencia');
    });
  });
});
