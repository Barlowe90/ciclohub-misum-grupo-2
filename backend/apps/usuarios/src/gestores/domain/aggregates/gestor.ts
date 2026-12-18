import { AggregateRoot } from '@app/shared-kernel';
import { EstadoGestor } from '../enums/estado-gestor';

export interface GestorProps {
  id: string;
  nombre: string;
  estado: EstadoGestor;
}

/**
 * Versión mínima del agregado Gestor para la HU: SCRUM-13 (necesito el
 * código de activación)
 * Adri lo completa en la HU: SCRUM-28 :D
 */
export class Gestor extends AggregateRoot {
  private constructor(private props: GestorProps) {
    super();
  }

  static reconstruir(props: GestorProps): Gestor {
    return new Gestor({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get estado(): EstadoGestor {
    return this.props.estado;
  }

  estaActivo(): boolean {
    return this.props.estado === EstadoGestor.ACTIVO;
  }
}
