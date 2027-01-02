import {
  AggregateRoot,
  DatoObligatorioError,
  Either,
  left,
  right,
  textoObligatorio,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { ErrorOcuparAnclaje, PuntoAnclaje } from '../entities/punto-anclaje';
import { EstadoEstacion } from '../enums/estado-estacion';
import {
  BicicletaNoAncladaError,
  BicicletaYaAncladaError,
  CapacidadInvalidaError,
  EstacionSinAnclajesLibresError,
} from '../errors/estacion.errors';
import {
  BicicletaAnclada,
  BicicletaDesanclada,
  EstacionLlena,
  EstacionRegistrada,
} from '../events/estacion.events';
import { Coordenadas } from '../value-objects/coordenadas';

export type ErrorRegistrarEstacion = DatoObligatorioError | CapacidadInvalidaError;
export type ErrorAnclarBicicleta =
  | DatoObligatorioError
  | BicicletaYaAncladaError
  | EstacionSinAnclajesLibresError
  | ErrorOcuparAnclaje;

export type ErrorDesanclarBicicleta = TransicionInvalidaError | BicicletaNoAncladaError;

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

  anclajesLibres(): number {
    return this.props.puntosAnclaje.filter((punto) => punto.estaLibre()).length;
  }

  estaLlena(): boolean {
    return this.anclajesLibres() === 0;
  }

  tieneBicicleta(bicicletaId: string): boolean {
    return this.props.puntosAnclaje.some((punto) => punto.bicicletaId === bicicletaId);
  }

  anclar(bicicletaId: string, ahora: Date): Either<ErrorAnclarBicicleta, void> {
    if (typeof bicicletaId !== 'string' || bicicletaId.trim() === '') {
      return left(new DatoObligatorioError('bicicletaId'));
    }

    const id = bicicletaId.trim();

    if (this.estado !== EstadoEstacion.OPERATIVA) {
      return left(new TransicionInvalidaError('Estacion', this.estado, 'anclar una bicicleta'));
    }

    if (this.tieneBicicleta(id)) {
      return left(new BicicletaYaAncladaError(id));
    }

    const libre = this.props.puntosAnclaje
      .filter((punto) => punto.estaLibre())
      .sort((a, b) => a.numero - b.numero)[0];

    if (!libre) {
      return left(new EstacionSinAnclajesLibresError(this.id));
    }

    const resultado = libre.ocupar(id);

    if (resultado.isLeft()) {
      return left(resultado.value);
    }

    this.registrar(new BicicletaAnclada(this.id, ahora, id, libre.id));

    if (this.estaLlena()) {
      this.registrar(new EstacionLlena(this.id, ahora, this.gestorId));
    }

    return right(undefined);
  }

  desanclar(bicicletaId: string, ahora: Date): Either<ErrorDesanclarBicicleta, void> {
    const estado = this.exigirNoBaja('desanclar una bicicleta');

    if (estado.isLeft()) {
      return left(estado.value);
    }

    const anclaje = this.props.puntosAnclaje.find((p) => p.bicicletaId === bicicletaId);

    if (!anclaje) {
      return left(new BicicletaNoAncladaError(bicicletaId));
    }

    anclaje.liberar();

    this.registrar(new BicicletaDesanclada(this.id, ahora, bicicletaId, anclaje.id));

    return right(undefined);
  }

  private exigirNoBaja(operacion: string): Either<TransicionInvalidaError, void> {
    if (this.estado === EstadoEstacion.BAJA) {
      return left(new TransicionInvalidaError('Estacion', this.estado, operacion));
    }

    return right(undefined);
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
