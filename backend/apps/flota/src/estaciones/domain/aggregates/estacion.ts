import {
  AggregateRoot,
  DatoObligatorioError,
  Either,
  left,
  right,
  textoObligatorio,
} from '@app/shared-kernel';
import { PuntoAnclaje } from '../entities/punto-anclaje';
import { EstadoEstacion } from '../enums/estado-estacion';
import { CapacidadInvalidaError } from '../errors/estacion.errors';
import { EstacionRegistrada } from '../events/estacion.events';
import { Coordenadas } from '../value-objects/coordenadas';

export type ErrorRegistrarEstacion = DatoObligatorioError | CapacidadInvalidaError;

export interface EstacionProps {
  id: string;
  gestorId: string;
  ubicacion: Coordenadas;
  direccion: string;
  estado: EstadoEstacion;
  puntosAnclaje: PuntoAnclaje[];
}

export interface RegistrarEstacionDatos {
  id: string;
  gestorId: string;
  ubicacion: Coordenadas;
  direccion: string;
  capacidad: number;
}

/** Estación de préstamo de un gestor. Contiene sus puntos de anclaje. */
export class Estacion extends AggregateRoot {
  private constructor(private readonly props: EstacionProps) {
    super();
  }

  /** Crea la estación operativa y vacía, con tantos puntos de anclaje como capacidad. */
  static registrar(
    datos: RegistrarEstacionDatos,
    generarId: () => string,
    ahora: Date,
  ): Either<ErrorRegistrarEstacion, Estacion> {
    if (!Number.isSafeInteger(datos.capacidad) || datos.capacidad <= 0) {
      return left(new CapacidadInvalidaError());
    }

    try {
      const estacion = new Estacion({
        id: textoObligatorio(datos.id, 'id'),
        gestorId: textoObligatorio(datos.gestorId, 'gestorId'),
        ubicacion: datos.ubicacion,
        direccion: textoObligatorio(datos.direccion, 'direccion'),
        estado: EstadoEstacion.OPERATIVA,
        puntosAnclaje: Array.from({ length: datos.capacidad }, (_, indice) =>
          PuntoAnclaje.crear(generarId(), indice + 1),
        ),
      });
      estacion.registrar(
        new EstacionRegistrada(estacion.id, ahora, estacion.gestorId, estacion.capacidad),
      );
      return right(estacion);
    } catch (error) {
      if (error instanceof DatoObligatorioError) {
        return left(error);
      }
      throw error;
    }
  }

  static reconstruir(props: EstacionProps): Estacion {
    return new Estacion({ ...props, puntosAnclaje: [...props.puntosAnclaje] });
  }

  get id(): string {
    return this.props.id;
  }

  get gestorId(): string {
    return this.props.gestorId;
  }

  get ubicacion(): Coordenadas {
    return this.props.ubicacion;
  }

  get direccion(): string {
    return this.props.direccion;
  }

  get estado(): EstadoEstacion {
    return this.props.estado;
  }

  get puntosAnclaje(): readonly PuntoAnclaje[] {
    return this.props.puntosAnclaje;
  }

  /** Número total de puntos de anclaje, estén o no habilitados. */
  get capacidad(): number {
    return this.props.puntosAnclaje.length;
  }
}
