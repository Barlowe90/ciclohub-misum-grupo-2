import { Email } from '../../../shared/domain/value-objects/email';
import { Administrador } from '../../domain/aggregates/administrador';
import { CredencialesInvalidasError } from '../../../shared/domain/errors/credenciales-invalidas.error';
import { IniciarSesionAdministradorUseCase } from './iniciar-sesion-administrador.use-case';

const EMAIL = 'dev@ciclohub.es';
const PASSWORD = 'contrasena-segura';

const ADMINISTRADOR = new Administrador({
  id: 'id-administrador',
  email: Email.crear(EMAIL),
  nombre: 'Equipo CicloHub',
  passwordHash: 'hash-guardado',
});

describe('IniciarSesionAdministradorUseCase', () => {
  let buscarPorEmail: jest.Mock;
  let verificar: jest.Mock;
  let emitir: jest.Mock;
  let casoDeUso: IniciarSesionAdministradorUseCase;

  beforeEach(() => {
    buscarPorEmail = jest.fn().mockResolvedValue(ADMINISTRADOR);
    verificar = jest.fn().mockResolvedValue(true);
    emitir = jest.fn().mockResolvedValue('token');
    casoDeUso = new IniciarSesionAdministradorUseCase(
      { buscarPorEmail },
      { hashear: jest.fn(), verificar },
      { emitir },
    );
  });

  it('devuelve un token con el id del administrador y el rol ADMIN', async () => {
    const sesion = await casoDeUso.ejecutar({ email: EMAIL, password: PASSWORD });

    expect(sesion).toEqual({ accessToken: 'token' });
    expect(emitir).toHaveBeenCalledWith({ sub: 'id-administrador', rol: 'ADMIN' });
  });

  it('busca el email en minúsculas y sin espacios', async () => {
    await casoDeUso.ejecutar({ email: '  DEV@CicloHub.es ', password: PASSWORD });

    expect(buscarPorEmail).toHaveBeenCalledWith(Email.crear(EMAIL));
  });

  it('lanza CredencialesInvalidasError si la contraseña es incorrecta', async () => {
    verificar.mockResolvedValue(false);

    await expect(casoDeUso.ejecutar({ email: EMAIL, password: 'otra' })).rejects.toThrow(
      CredencialesInvalidasError,
    );
  });

  it('lanza CredencialesInvalidasError si el email no está registrado', async () => {
    buscarPorEmail.mockResolvedValue(null);

    await expect(
      casoDeUso.ejecutar({ email: 'otro@ciclohub.es', password: PASSWORD }),
    ).rejects.toThrow(CredencialesInvalidasError);
  });

  it('lanza CredencialesInvalidasError si el email no es válido', async () => {
    await expect(
      casoDeUso.ejecutar({ email: 'no-es-un-email', password: PASSWORD }),
    ).rejects.toThrow(CredencialesInvalidasError);
  });
});
