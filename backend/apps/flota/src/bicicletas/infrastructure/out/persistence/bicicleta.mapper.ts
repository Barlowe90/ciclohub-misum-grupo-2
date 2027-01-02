import { Periodo } from '@app/shared-kernel';
import { Bicicleta } from '../../../domain/aggregates/bicicleta';
import { EstanciaBicicleta } from '../../../domain/value-objects/estancia-bicicleta';
import { BicicletaEntity } from './bicicleta.entity';
import { EstanciaBicicletaEntity } from './estancia-bicicleta.entity';

export const BicicletaMapper = {
  aEntidad(bicicleta: Bicicleta): BicicletaEntity {
    return {
      id: bicicleta.id,
      gestorId: bicicleta.gestorId,
      codigo: bicicleta.codigo,
      modelo: bicicleta.modelo,
      estado: bicicleta.estado,
      fechaAlta: bicicleta.fechaAlta,
      alquilerId: bicicleta.alquilerId ?? null,
    };
  },

  aEstancias(bicicleta: Bicicleta): Omit<EstanciaBicicletaEntity, 'id'>[] {
    return bicicleta.estancias.map((estancia) => ({
      bicicletaId: bicicleta.id,
      estacionId: estancia.estacionId,
      fechaInicio: estancia.periodo.inicio,
      fechaFin: estancia.periodo.fin ?? null,
    }));
  },

  aDominio(bicicleta: BicicletaEntity, estancias: EstanciaBicicletaEntity[]): Bicicleta {
    return Bicicleta.reconstruir({
      id: bicicleta.id,
      gestorId: bicicleta.gestorId,
      codigo: bicicleta.codigo,
      modelo: bicicleta.modelo,
      estado: bicicleta.estado,
      fechaAlta: bicicleta.fechaAlta,
      alquilerId: bicicleta.alquilerId ?? undefined,
      estancias: estancias.map(({ estacionId, fechaInicio, fechaFin }) =>
        EstanciaBicicleta.reconstruir(
          estacionId,
          fechaFin ? Periodo.cerrado(fechaInicio, fechaFin) : Periodo.abierto(fechaInicio),
        ),
      ),
    });
  },
};
