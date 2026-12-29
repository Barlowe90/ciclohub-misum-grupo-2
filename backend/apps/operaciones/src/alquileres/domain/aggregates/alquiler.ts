import {
  AggregateRoot,
  Either,
  left,
  Periodo,
  right,
  textoObligatorio,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { EstadoAlquiler } from '../enums/estado-alquiler';
import { AlquilerIniciado } from '../events/alquiler.events';

export interface AlquilerProps {
  id: string;
  usuarioId: string;
  gestorId: string;
  bicicletaId: string;
  estado: EstadoAlquiler;
  periodo?: Periodo;
}

export interface SolicitarAlquilerDatos {
  id: string;
  usuarioId: string;
  gestorId: string;
  bicicletaId: string;
}

/** Primero se solicita y luego se inicia cuando flota confirma que la bicicleta está disponible. */
export class Alquiler extends AggregateRoot {
  private constructor(private readonly props: AlquilerProps) {
    super();
  }

  get id(): string {
    return this.props.id;
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  get gestorId(): string {
    return this.props.gestorId;
  }

  get bicicletaId(): string {
    return this.props.bicicletaId;
  }

  get estado(): EstadoAlquiler {
    return this.props.estado;
  }

  /** Vacio hasta que se inicia el alquiler. */
  get periodo(): Periodo | undefined {
    return this.props.periodo;
  }

  static solicitar(datos: SolicitarAlquilerDatos): Alquiler {
    return new Alquiler({
      id: textoObligatorio(datos.id, 'id'),
      usuarioId: textoObligatorio(datos.usuarioId, 'usuarioId'),
      gestorId: textoObligatorio(datos.gestorId, 'gestorId'),
      bicicletaId: textoObligatorio(datos.bicicletaId, 'bicicletaId'),
      estado: EstadoAlquiler.SOLICITADO,
    });
  }

  iniciar(ahora: Date): Either<TransicionInvalidaError, void> {
    if (this.estado !== EstadoAlquiler.SOLICITADO) {
      return left(new TransicionInvalidaError('Alquiler', this.estado, 'iniciar'));
    }

    this.props.periodo = Periodo.abierto(ahora);
    this.props.estado = EstadoAlquiler.ACTIVO;
    this.registrar(new AlquilerIniciado(this.id, ahora, this.usuarioId, this.bicicletaId));
    return right(undefined);
  }

  rechazar(): Either<TransicionInvalidaError, void> {
    if (this.estado !== EstadoAlquiler.SOLICITADO) {
      return left(new TransicionInvalidaError('Alquiler', this.estado, 'rechazar'));
    }

    this.props.estado = EstadoAlquiler.RECHAZADO;
    return right(undefined);
  }
}
