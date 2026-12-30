import { Email } from '../../../shared/domain/value-objects/email';
import { Periodo, left, right } from '@app/shared-kernel';
import { Suscripcion } from '../../../gestores/domain/entities/suscripcion';
import { EstadoSuscripcion } from '../../../gestores/domain/enums/estado-suscripcion';
import { PlanSuscripcion } from '../../../gestores/domain/enums/plan-suscripcion';
import { TipoGestor } from '../../../gestores/domain/enums/tipo-gestor';
import { PoliticaUso } from '../../../gestores/domain/value-objects/politica-uso';
import { Gestor } from '../../../gestores/domain/aggregates/gestor';
import { EstadoGestor } from '../../../gestores/domain/enums/estado-gestor';
import { CodigoActivacion } from '../../domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../domain/enums/estado-codigo';
import {
  CodigoNoUnicoError,
  GestorNoActivoError,
  GestorNoEncontradoError,
  EnvioCodigoFallidoError,
} from '../../domain/errors/codigo-activacion.errors';
import {
  DIAS_VALIDEZ_CODIGO,
  GenerarCodigoActivacionUseCase,
  MAX_INTENTOS_CODIGO_UNICO,
  CodigoActivacionGenerado,
} from './generar-codigo-activacion.use-case';
import { EmailInvalidoError } from '../../../shared/domain/errors/email-invalido.error';

const AHORA = new Date('2026-12-17T10:00:00Z');
const GESTOR_ID = 'gestor-1';
const CODIGO = 'ABCD-EFGH-JKMN';
const OTRO_CODIGO = 'PQRS-TVWX-YZ23';
const EMAIL = 'ana@ejemplo.com';

const gestorCon = (estado: EstadoGestor): Gestor =>
  Gestor.reconstruir({
    id: GESTOR_ID,
    nombre: 'Ayuntamiento de Murcia',
    cif: 'P3003000A',
    tipo: TipoGestor.AYUNTAMIENTO,
    estado,
    suscripcion:
      estado === EstadoGestor.PENDIENTE
        ? null
        : Suscripcion.reconstruir({
            id: 'suscripcion-1',
            plan: PlanSuscripcion.BASICO,
            vigencia:
              estado === EstadoGestor.BAJA ? Periodo.cerrado(AHORA, AHORA) : Periodo.abierto(AHORA),
            estado:
              estado === EstadoGestor.BAJA ? EstadoSuscripcion.CANCELADA : EstadoSuscripcion.ACTIVA,
          }),
    politicaUso: PoliticaUso.crear({
      limiteDiarioMin: 60,
      limiteSemanalMin: 180,
      maxReservaMin: 30,
    }),
  });

const codigoExistente = (): CodigoActivacion =>
  CodigoActivacion.emitir(
    {
      id: 'existente',
      gestorId: GESTOR_ID,
      email: Email.crear(EMAIL),
      codigoHash: 'hash-existente',
      validoHasta: AHORA,
    },
    AHORA,
  );

describe('GenerarCodigoActivacionUseCase', () => {
  let buscarPorId: jest.Mock;
  let buscarPorHash: jest.Mock;
  let guardar: jest.Mock;
  let generar: jest.Mock;
  let calcular: jest.Mock;
  let casoDeUso: GenerarCodigoActivacionUseCase;
  let enviar: jest.Mock;
  let anularAnteriores: jest.Mock;

  beforeEach(() => {
    buscarPorId = jest.fn().mockResolvedValue(gestorCon(EstadoGestor.ACTIVO));
    buscarPorHash = jest.fn().mockResolvedValue(null);
    guardar = jest.fn().mockResolvedValue(undefined);
    generar = jest.fn().mockReturnValueOnce(CODIGO).mockReturnValueOnce(OTRO_CODIGO);
    calcular = jest.fn((codigo: string) => `hash(${codigo})`);
    enviar = jest.fn().mockResolvedValue(right(undefined));
    anularAnteriores = jest.fn().mockResolvedValue(undefined);
    casoDeUso = new GenerarCodigoActivacionUseCase(
      {
        buscarPorId,
        buscarPorCif: jest.fn(),
        listar: jest.fn(),
        guardarActivacion: jest.fn(),
        guardar: jest.fn(),
      },
      {
        buscarPorId: jest.fn(),
        buscarPorHash,
        buscarPendientes: jest.fn(),
        guardar,
        anularAnteriores,
      },
      { generar },
      { calcular },
      { enviar },
      { ahora: () => new Date(AHORA) },
    );
  });

  /** El código que recibió el repositorio en la primera llamada a guardar. */
  const codigoGuardado = (): CodigoActivacion => (guardar.mock.calls[0] as [CodigoActivacion])[0];

  const generarValido = async (): Promise<CodigoActivacionGenerado> => {
    const resultado = await casoDeUso.ejecutar({ gestorId: GESTOR_ID, email: EMAIL });
    if (resultado.isLeft()) {
      throw resultado.value;
    }
    return resultado.value;
  };

  describe('generación válida', () => {
    it('devuelve el código sin hash, su id y su fecha de caducidad', async () => {
      const resultado = await generarValido();

      expect(resultado.codigo).toBe(CODIGO);
      expect(resultado.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(resultado.validoHasta).toEqual(
        new Date(AHORA.getTime() + DIAS_VALIDEZ_CODIGO * 24 * 60 * 60 * 1000),
      );
    });

    it('guarda el código emitido, asociado al gestor que lo pide', async () => {
      const resultado = await generarValido();

      expect(buscarPorId).toHaveBeenCalledWith(GESTOR_ID);
      expect(guardar).toHaveBeenCalledTimes(1);
      const guardado = codigoGuardado();
      expect(guardado.id).toBe(resultado.id);
      expect(guardado.gestorId).toBe(GESTOR_ID);
      expect(guardado.email.valor).toBe(EMAIL);
      expect(guardado.estado).toBe(EstadoCodigo.EMITIDO);
      expect(guardado.validez.inicio).toEqual(AHORA);
      expect(guardado.validez.fin).toEqual(resultado.validoHasta);
    });

    it('guarda solo el hash del código a partir del cálculo con el código', async () => {
      await generarValido();

      expect(calcular).toHaveBeenCalledWith(CODIGO);
      expect(codigoGuardado().codigoHash).toBe(`hash(${CODIGO})`);
    });

    it('genera otro código si el primero ya existe, para que sea único', async () => {
      buscarPorHash.mockResolvedValueOnce(codigoExistente());

      const resultado = await generarValido();

      expect(resultado.codigo).toBe(OTRO_CODIGO);
      expect(buscarPorHash).toHaveBeenNthCalledWith(1, `hash(${CODIGO})`);
      expect(buscarPorHash).toHaveBeenNthCalledWith(2, `hash(${OTRO_CODIGO})`);
      // Se guarda el segundo código
      expect(codigoGuardado().codigoHash).toBe(`hash(${OTRO_CODIGO})`);
    });

    it(`se rinde tras ${MAX_INTENTOS_CODIGO_UNICO} intentos sin un código libre`, async () => {
      generar.mockReturnValue(CODIGO);
      buscarPorHash.mockResolvedValue(codigoExistente());

      await expect(casoDeUso.ejecutar({ gestorId: GESTOR_ID, email: EMAIL })).rejects.toThrow(
        CodigoNoUnicoError,
      );
      expect(buscarPorHash).toHaveBeenCalledTimes(MAX_INTENTOS_CODIGO_UNICO);
      expect(guardar).not.toHaveBeenCalled();
    });
  });

  describe('envío al usuario', () => {
    it('envía el código en claro al email autorizado y anula los anteriores', async () => {
      const { codigo, validoHasta } = await generarValido();

      expect(enviar).toHaveBeenCalledTimes(1);
      expect(enviar).toHaveBeenCalledWith({ email: Email.crear(EMAIL), codigo, validoHasta });
      expect(anularAnteriores).toHaveBeenCalledWith(codigoGuardado());
    });

    it('si el envío falla, anula el código nuevo y conserva los anteriores', async () => {
      const error = new EnvioCodigoFallidoError();
      enviar.mockResolvedValue(left(error));

      const resultado = await casoDeUso.ejecutar({ gestorId: GESTOR_ID, email: EMAIL });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBe(error);
      expect(guardar).toHaveBeenCalledTimes(2);
      expect(codigoGuardado().estado).toBe(EstadoCodigo.REVOCADO);
      expect(anularAnteriores).not.toHaveBeenCalled();
    });
  });

  describe('solicitud no válida', () => {
    it.each([EstadoGestor.PENDIENTE, EstadoGestor.SUSPENDIDO, EstadoGestor.BAJA])(
      'rechaza a un gestor %s sin generar ningún código',
      async (estado) => {
        buscarPorId.mockResolvedValue(gestorCon(estado));

        const resultado = await casoDeUso.ejecutar({ gestorId: GESTOR_ID, email: EMAIL });

        expect(resultado.isLeft()).toBe(true);
        expect(resultado.value).toBeInstanceOf(GestorNoActivoError);
        expect(generar).not.toHaveBeenCalled();
        expect(guardar).not.toHaveBeenCalled();
      },
    );

    it('rechaza a un gestor que no existe sin generar ningún código', async () => {
      buscarPorId.mockResolvedValue(null);

      const resultado = await casoDeUso.ejecutar({ gestorId: 'no-existe', email: EMAIL });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
      expect(generar).not.toHaveBeenCalled();
      expect(guardar).not.toHaveBeenCalled();
    });

    it('rechaza un email no válido sin generar ningún código', async () => {
      const resultado = await casoDeUso.ejecutar({ gestorId: GESTOR_ID, email: 'ana@' });

      expect(resultado.isLeft()).toBe(true);
      expect(resultado.value).toBeInstanceOf(EmailInvalidoError);
      expect(generar).not.toHaveBeenCalled();
      expect(guardar).not.toHaveBeenCalled();
    });
  });
});
