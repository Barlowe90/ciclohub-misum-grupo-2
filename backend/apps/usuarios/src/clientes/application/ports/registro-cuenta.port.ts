import { CodigoActivacion } from '../../../codigos-activacion/domain/aggregates/codigo-activacion';
import { Cliente } from '../../domain/aggregates/cliente';

/**
 * Guarda en una sola transacción el cliente nuevo y el código ya canjeado,
 * para no dejar una cuenta creada con el código sin consumir ni al revés.
 *
 * La implementación debe lanzar:
 * - `CodigoActivacionInvalidoError` si el código ya no estaba EMITIDO al guardar
 *   (otro registro lo ha usado a la vez).
 * - `EmailYaRegistradoError` si el email ya existe en el gestor.
 */
export abstract class RegistroCuenta {
  abstract registrar(cliente: Cliente, codigo: CodigoActivacion): Promise<void>;
}
