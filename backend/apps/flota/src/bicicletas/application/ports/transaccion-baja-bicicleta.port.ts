import { BicicletaRepository } from '../../domain/repositories/bicicleta.repository';
import { EstacionRepository } from '../../../estaciones/domain/repositories/estacion.repository';

export abstract class TransaccionBajaBicicleta {
  abstract ejecutar<T>(
    operacion: (bicicletas: BicicletaRepository, estaciones: EstacionRepository) => Promise<T>,
  ): Promise<T>;
}
