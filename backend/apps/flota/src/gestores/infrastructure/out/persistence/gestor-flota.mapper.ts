import { GestorFlota } from '../../../domain/entities/gestor-flota';
import { GestorFlotaEntity } from './gestor-flota.entity';

export const GestorFlotaMapper = {
  aDominio(fila: GestorFlotaEntity): GestorFlota {
    return GestorFlota.reconstruir({ id: fila.id, plan: fila.plan, activo: fila.activo });
  },

  aEntidad(gestor: GestorFlota): GestorFlotaEntity {
    return { id: gestor.id, plan: gestor.plan, activo: gestor.activo };
  },
};
