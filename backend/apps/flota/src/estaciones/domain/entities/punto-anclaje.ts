import { EstadoAnclaje } from '../enums/estado-anclaje';
import { Either, left, right, TransicionInvalidaError } from '@app/shared-kernel';
import { AnclajeOcupadoError } from '../errors/estacion.errors';

export type ErrorOcuparAnclaje = AnclajeOcupadoError | TransicionInvalidaError;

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

  /** Uso interno de Estacion. */
  liberar(): void {
    this.props.bicicletaId = undefined;
  }

  estaOcupado(): boolean {
    return this.props.bicicletaId !== undefined;
  }

  estaLibre(): boolean {
    return this.props.estado === EstadoAnclaje.HABILITADO && !this.estaOcupado();
  }

  ocupar(bicicletaId: string): Either<ErrorOcuparAnclaje, void> {
    if (this.props.estado !== EstadoAnclaje.HABILITADO) {
      return left(new TransicionInvalidaError('PuntoAnclaje', this.props.estado, 'ocupar'));
    }

    if (this.estaOcupado()) {
      return left(new AnclajeOcupadoError(this.id));
    }

    this.props.bicicletaId = bicicletaId;

    return right(undefined);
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
