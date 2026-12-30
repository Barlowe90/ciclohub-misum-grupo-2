import { DatoObligatorioError } from '@app/shared-kernel';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { CifInvalidoError, GestorYaRegistradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUsoInvalidaError } from '../../domain/value-objects/politica-uso';
import { CrearGestorCommand } from '../commands/crear-gestor.command';
import { CrearGestorUseCase } from './crear-gestor.use-case';

describe('CrearGestorUseCase', () => {
  const datos: CrearGestorCommand = {
    nombre: 'Ayuntamiento de Murcia',
    cif: 'p3003000a',
    tipo: TipoGestor.AYUNTAMIENTO,
    politicaUso: {
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    },
  };

  let guardar: jest.MockedFunction<GestorRepository['guardar']>;
  let casoDeUso: CrearGestorUseCase;

  beforeEach(() => {
    guardar = jest.fn().mockResolvedValue(undefined); // simula que el repo se guarda correctamente

    casoDeUso = new CrearGestorUseCase(
      {
        guardar,
        buscarPorId: jest.fn(),
        buscarPorCif: jest.fn(),
        listar: jest.fn(),
        guardarActivacion: jest.fn(),
      },
      { ahora: () => new Date('2026-12-23T10:00:00Z') },
    );
  });

  it('crea y guarda un gestor pendiente de activación', async () => {
    const resultado = await casoDeUso.ejecutar(datos);

    expect(guardar).toHaveBeenCalledTimes(1);

    const gestor = guardar.mock.calls[0][0];

    expect(gestor.estado).toBe(EstadoGestor.PENDIENTE);
    expect(gestor.suscripcion).toBeNull();
    expect(gestor.politicaUso).toMatchObject(datos.politicaUso);

    expect(resultado).toEqual({
      id: gestor.id,
      nombre: datos.nombre,
      cif: 'P3003000A',
      tipo: datos.tipo,
      estado: EstadoGestor.PENDIENTE,
    });
  });

  it('rechaza un CIF inválido sin guardar el gestor', async () => {
    await expect(casoDeUso.ejecutar({ ...datos, cif: 'INVALIDO' })).rejects.toThrow(
      CifInvalidoError,
    );

    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza un nombre vacío sin guardar el gestor', async () => {
    await expect(casoDeUso.ejecutar({ ...datos, nombre: '' })).rejects.toThrow(
      DatoObligatorioError,
    );

    expect(guardar).not.toHaveBeenCalled();
  });

  it('rechaza una política de uso inválida sin guardar el gestor', async () => {
    await expect(
      casoDeUso.ejecutar({
        ...datos,
        politicaUso: {
          ...datos.politicaUso,
          limiteSemanalMin: 59,
        },
      }),
    ).rejects.toThrow(PoliticaUsoInvalidaError);

    expect(guardar).not.toHaveBeenCalled();
  });

  it('propaga el error cuando ya existe un gestor con el mismo CIF', async () => {
    const error = new GestorYaRegistradoError('P3003000A');
    guardar.mockRejectedValue(error);

    await expect(casoDeUso.ejecutar(datos)).rejects.toBe(error);
  });

  it('propaga los errores técnicos de persistencia', async () => {
    const error = new Error('Error de conexión con PostgreSQL');
    guardar.mockRejectedValue(error); // simula que falla la persistencia

    await expect(casoDeUso.ejecutar(datos)).rejects.toBe(error);
  });
});
