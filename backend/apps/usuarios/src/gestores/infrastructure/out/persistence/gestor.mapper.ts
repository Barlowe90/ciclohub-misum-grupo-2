import { Gestor } from '../../../domain/aggregates/gestor';
import { EstadoGestor } from '../../../domain/enums/estado-gestor';
import { GestorEntity } from './gestor.entity';

export const GestorMapper = {
  aDominio(fila: GestorEntity): Gestor {
    return Gestor.reconstruir({
      id: fila.id,
      nombre: fila.nombre,
      estado: fila.estado as EstadoGestor,
    });
  },

  aEntidad(gestor: Gestor): GestorEntity {
    const fila = new GestorEntity();
    fila.id = gestor.id;
    fila.nombre = gestor.nombre;
    fila.estado = gestor.estado;
    return fila;
  },
};
