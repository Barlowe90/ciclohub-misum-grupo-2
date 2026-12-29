import { Alquiler } from '../../../domain/aggregates/alquiler';
import { EstadoAlquiler } from '../../../domain/enums/estado-alquiler';
import { MotivoRechazo } from '../../../domain/enums/motivo-rechazo';

export class AlquilerResponseDto {
  id!: string;
  bicicletaId!: string;
  estado!: EstadoAlquiler;
  fechaInicio!: Date | null;
  motivoRechazo!: MotivoRechazo | null;

  static desde(alquiler: Alquiler): AlquilerResponseDto {
    return {
      id: alquiler.id,
      bicicletaId: alquiler.bicicletaId,
      estado: alquiler.estado,
      fechaInicio: alquiler.periodo?.inicio ?? null,
      motivoRechazo: alquiler.motivoRechazo ?? null,
    };
  }
}
