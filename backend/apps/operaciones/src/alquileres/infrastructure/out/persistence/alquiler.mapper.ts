import { Periodo } from '@app/shared-kernel';
import { Alquiler } from '../../../domain/aggregates/alquiler';
import { AlquilerEntity } from './alquiler.entity';

export const AlquilerMapper = {
  aEntidad(alquiler: Alquiler): AlquilerEntity {
    return {
      id: alquiler.id,
      usuarioId: alquiler.usuarioId,
      gestorId: alquiler.gestorId,
      bicicletaId: alquiler.bicicletaId,
      estado: alquiler.estado,
      fechaInicio: alquiler.periodo?.inicio ?? null,
      fechaFin: alquiler.periodo?.fin ?? null,
      motivoRechazo: alquiler.motivoRechazo ?? null,
    };
  },

  aDominio(fila: AlquilerEntity): Alquiler {
    return Alquiler.reconstruir({
      id: fila.id,
      usuarioId: fila.usuarioId,
      gestorId: fila.gestorId,
      bicicletaId: fila.bicicletaId,
      estado: fila.estado,
      periodo: aPeriodo(fila),
      motivoRechazo: fila.motivoRechazo ?? undefined,
    });
  },
};

function aPeriodo({ fechaInicio, fechaFin }: AlquilerEntity): Periodo | undefined {
  if (!fechaInicio) {
    return undefined;
  }
  return fechaFin ? Periodo.cerrado(fechaInicio, fechaFin) : Periodo.abierto(fechaInicio);
}
