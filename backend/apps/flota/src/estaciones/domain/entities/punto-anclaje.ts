import { EstadoAnclaje } from '../enums/estado-anclaje';

export interface PuntoAnclajeProps {
  id: string;
  numero: number;
  estado: EstadoAnclaje;
  bicicletaId?: string;
}

/** Entidad interna de Estacion. Cada punto puede tener una bicicleta anclada. */
export class PuntoAnclaje {
  private constructor(private readonly props: PuntoAnclajeProps) {}

  static crear(id: string, numero: number): PuntoAnclaje {
    return new PuntoAnclaje({ id, numero, estado: EstadoAnclaje.HABILITADO });
  }

  static reconstruir(props: PuntoAnclajeProps): PuntoAnclaje {
    return new PuntoAnclaje({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get numero(): number {
    return this.props.numero;
  }

  get estado(): EstadoAnclaje {
    return this.props.estado;
  }

  get bicicletaId(): string | undefined {
    return this.props.bicicletaId;
  }
}
