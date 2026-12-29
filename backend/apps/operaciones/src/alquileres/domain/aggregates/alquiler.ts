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
import { MotivoRechazo } from '../enums/motivo-rechazo';
import { AlquilerIniciado, AlquilerSolicitado } from '../events/alquiler.events';

const MS_POR_MINUTO = 60000;

export interface AlquilerProps {
  id: string;
  usuarioId: string;
  gestorId: string;
  bicicletaId: string;
  estado: EstadoAlquiler;
  periodo?: Periodo;
  motivoRechazo?: MotivoRechazo;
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

  get motivoRechazo(): MotivoRechazo | undefined {
    return this.props.motivoRechazo;
  }

  /** Un usuario solo puede tener un alquiler en curso. */
  get enCurso(): boolean {
    return this.estado === EstadoAlquiler.SOLICITADO || this.estado === EstadoAlquiler.ACTIVO;
  }

  static solicitar(datos: SolicitarAlquilerDatos, ahora: Date): Alquiler {
    const alquiler = new Alquiler({
      id: textoObligatorio(datos.id, 'id'),
      usuarioId: textoObligatorio(datos.usuarioId, 'usuarioId'),
      gestorId: textoObligatorio(datos.gestorId, 'gestorId'),
      bicicletaId: textoObligatorio(datos.bicicletaId, 'bicicletaId'),
      estado: EstadoAlquiler.SOLICITADO,
    });
    alquiler.registrar(
      new AlquilerSolicitado(alquiler.id, ahora, alquiler.gestorId, alquiler.bicicletaId),
    );
    return alquiler;
  }

  static reconstruir(props: AlquilerProps): Alquiler {
    return new Alquiler({ ...props });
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

  minutosDesde(desde: Date): number {
    const periodo = this.periodo;
    if (!periodo?.fin || periodo.fin <= desde) {
      return 0;
    }
    const inicio = periodo.inicio > desde ? periodo.inicio : desde;
    return (periodo.fin.getTime() - inicio.getTime()) / MS_POR_MINUTO;
  }

  rechazar(motivo: MotivoRechazo): Either<TransicionInvalidaError, void> {
    if (this.estado !== EstadoAlquiler.SOLICITADO) {
      return left(new TransicionInvalidaError('Alquiler', this.estado, 'rechazar'));
    }

    this.props.estado = EstadoAlquiler.RECHAZADO;
    this.props.motivoRechazo = motivo;
    return right(undefined);
  }
}
