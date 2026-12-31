import { Operario } from '../../../domain/aggregates/operario';
import { OperarioEntity } from './operario.entity';

export const OperarioMapper = {
  aEntidad(operario: Operario): OperarioEntity {
    const fila = new OperarioEntity();
    fila.id = operario.id;
    fila.gestorId = operario.gestorId;
    fila.email = operario.email.valor;
    fila.passwordHash = operario.passwordHash;
    fila.nombre = operario.nombre;
    fila.estado = operario.estado;
    fila.fechaAlta = operario.fechaAlta;
    fila.fechaBaja = operario.fechaBaja ?? null;
    return fila;
  },
};
