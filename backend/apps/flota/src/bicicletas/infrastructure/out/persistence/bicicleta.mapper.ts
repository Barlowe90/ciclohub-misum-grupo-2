import { Bicicleta } from '../../../domain/aggregates/bicicleta';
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
};
