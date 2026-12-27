import { Either, left, right } from '@app/shared-kernel';
import { GestorNoEncontradoError } from '../../../gestores/domain/errors/gestor.errors';
import { GestorRepository } from '../../../gestores/domain/repositories/gestor.repository';
import { GestorNoActivoError } from '../../domain/errors/cliente.errors';

export type ErrorGestor = GestorNoEncontradoError | GestorNoActivoError;

/** El gestor debe existir y estar activo para consultar a sus usuarios. */
export const comprobarGestor = async (
  gestores: GestorRepository,
  gestorId: string,
): Promise<Either<ErrorGestor, void>> => {
  const gestor = await gestores.buscarPorId(gestorId);
  if (!gestor) {
    return left(new GestorNoEncontradoError(gestorId));
  }
  if (!gestor.estaActivo()) {
    return left(new GestorNoActivoError(gestorId));
  }
  return right(undefined);
};
