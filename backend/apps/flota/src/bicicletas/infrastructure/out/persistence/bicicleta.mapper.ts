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
      fechaBaja: bicicleta.fechaBaja ?? null,
      motivoBaja: bicicleta.motivoBaja ?? null,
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

  aDominio(entidad: BicicletaEntity, estancias: EstanciaBicicletaEntity[]): Bicicleta {
    try {
      const estanciasDominio = [...estancias]
        .sort(
          (a, b) =>
            a.fechaInicio.getTime() - b.fechaInicio.getTime() ||
            Number(a.fechaFin === null) - Number(b.fechaFin === null),
        )
        .map((estancia) => {
          const periodo =
            estancia.fechaFin === null
              ? Periodo.abierto(estancia.fechaInicio)
              : Periodo.cerrado(estancia.fechaInicio, estancia.fechaFin);

          const resultado = EstanciaBicicleta.reconstruir(estancia.estacionId, periodo);

          if (resultado.isLeft()) {
            throw resultado.value;
          }

          return resultado.value;
        });

      const bicicleta = Bicicleta.reconstruir({
        id: entidad.id,
        gestorId: entidad.gestorId,
        codigo: entidad.codigo,
        modelo: entidad.modelo,
        estado: entidad.estado,
        fechaAlta: entidad.fechaAlta,
        fechaBaja: entidad.fechaBaja ?? undefined,
        motivoBaja: entidad.motivoBaja ?? undefined,
        estancias: estanciasDominio,
      });

      if (bicicleta.isLeft()) {
        throw bicicleta.value;
      }

      return bicicleta.value;
    } catch (error) {
      throw new Error(`No se ha podido reconstruir la bicicleta ${entidad.id}`, { cause: error });
    }
  },
};
