import {
  AggregateRoot,
  DatoObligatorioError,
  Either,
  left,
  PeriodoInvalidoError,
  right,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { EstadoBicicleta } from '../enums/estado-bicicleta';
import {
  BicicletaDadaDeAlta,
  BicicletaDadaDeBaja,
  EstadoBicicletaCambiado,
} from '../events/bicicleta.events';
import { ErrorIniciarEstancia, EstanciaBicicleta } from '../value-objects/estancia-bicicleta';
import {
  HistorialEstanciasInvalidoError,
  MotivoBajaDemasiadoLargoError,
} from '../errors/bicicleta.errors';

export type ErrorDarDeAltaBicicleta = DatoObligatorioError | ErrorIniciarEstancia;

export type ErrorDarDeBajaBicicleta =
  | DatoObligatorioError
  | PeriodoInvalidoError
  | TransicionInvalidaError
  | MotivoBajaDemasiadoLargoError;

export interface BicicletaProps {
  id: string;
  gestorId: string;
  codigo: string;
  modelo: string;
  fechaAlta: Date;
  fechaBaja?: Date;
  motivoBaja?: string;
  estado: EstadoBicicleta;
  estancias: EstanciaBicicleta[];
}

export interface DarDeAltaBicicletaDatos {
  id: string;
  gestorId: string;
  codigo: string;
  modelo: string;
  estacionId: string;
}

const { DISPONIBLE, AVERIADA, PENDIENTE_BAJA, BAJA } = EstadoBicicleta;

export class Bicicleta extends AggregateRoot {
  private constructor(private readonly props: BicicletaProps) {
    super();
  }

  static reconstruir(props: BicicletaProps): Either<HistorialEstanciasInvalidoError, Bicicleta> {
    const abiertas = props.estancias.filter((e) => e.estaAbierta());
    const ultima = props.estancias.at(-1);
    if (abiertas.length > 1 || (abiertas.length === 1 && abiertas[0] !== ultima)) {
      return left(new HistorialEstanciasInvalidoError(props.id));
    }
    return right(new Bicicleta({ ...props, estancias: [...props.estancias] }));
  }

  /** Alta de una bicicleta nueva, que queda disponible en la estación indicada. */
  static darDeAlta(
    datos: DarDeAltaBicicletaDatos,
    ahora: Date,
  ): Either<ErrorDarDeAltaBicicleta, Bicicleta> {
    const campos = {
      id: datos.id,
      gestorId: datos.gestorId,
      codigo: datos.codigo,
      modelo: datos.modelo,
    };

    for (const [campo, valor] of Object.entries(campos)) {
      if (typeof valor !== 'string' || valor.trim() === '') {
        return left(new DatoObligatorioError(campo));
      }
    }

    const estancia = EstanciaBicicleta.iniciar(datos.estacionId, ahora);

    if (estancia.isLeft()) {
      return left(estancia.value);
    }

    const bicicleta = new Bicicleta({
      id: datos.id.trim(),
      gestorId: datos.gestorId.trim(),
      codigo: datos.codigo.trim(),
      modelo: datos.modelo.trim(),
      fechaAlta: new Date(ahora),
      estado: DISPONIBLE,
      estancias: [estancia.value],
    });

    bicicleta.registrar(
      new BicicletaDadaDeAlta(bicicleta.id, ahora, bicicleta.gestorId, estancia.value.estacionId),
    );

    return right(bicicleta);
  }

  /** El gestor hace efectiva la baja. */
  darDeBaja(motivo: string, ahora: Date): Either<ErrorDarDeBajaBicicleta, void> {
    if (typeof motivo !== 'string' || motivo.trim() === '') {
      return left(new DatoObligatorioError('motivo'));
    }

    if (!(ahora instanceof Date) || Number.isNaN(ahora.getTime())) {
      return left(new PeriodoInvalidoError('La fecha de baja no es válida'));
    }

    const motivoLimpio = motivo.trim();

    if (Array.from(motivoLimpio).length > 255) {
      return left(new MotivoBajaDemasiadoLargoError());
    }

    const estanciaCerrada = this.prepararCierreEstancia(ahora);

    if (estanciaCerrada.isLeft()) {
      return left(estanciaCerrada.value);
    }

    const transicion = this.transitar(
      [DISPONIBLE, AVERIADA, PENDIENTE_BAJA],
      BAJA,
      'dar de baja',
      ahora,
    );

    if (transicion.isLeft()) {
      return left(transicion.value);
    }

    if (estanciaCerrada.value !== undefined) {
      this.props.estancias[this.props.estancias.length - 1] = estanciaCerrada.value;
    }

    this.props.fechaBaja = new Date(ahora);
    this.props.motivoBaja = motivoLimpio;
    this.registrar(new BicicletaDadaDeBaja(this.id, ahora, motivoLimpio));

    return right(undefined);
  }

  private estanciaAbierta(): EstanciaBicicleta | undefined {
    const ultima = this.props.estancias.at(-1);
    return ultima?.estaAbierta() ? ultima : undefined;
  }

  private prepararCierreEstancia(
    ahora: Date,
  ): Either<PeriodoInvalidoError, EstanciaBicicleta | undefined> {
    const abierta = this.estanciaAbierta();
    if (!abierta) {
      return right(undefined);
    }
    return abierta.cerrar(ahora);
  }

  private transitar(
    desde: EstadoBicicleta[],
    hacia: EstadoBicicleta,
    operacion: string,
    ahora: Date,
  ): Either<TransicionInvalidaError, void> {
    const anterior = this.props.estado;
    if (!desde.includes(anterior)) {
      return left(new TransicionInvalidaError('Bicicleta', anterior, operacion));
    }
    this.props.estado = hacia;
    this.registrar(new EstadoBicicletaCambiado(this.id, ahora, anterior, hacia));
    return right(undefined);
  }

  get id(): string {
    return this.props.id;
  }

  get gestorId(): string {
    return this.props.gestorId;
  }

  get codigo(): string {
    return this.props.codigo;
  }

  get modelo(): string {
    return this.props.modelo;
  }

  get fechaAlta(): Date {
    return new Date(this.props.fechaAlta);
  }

  get fechaBaja(): Date | undefined {
    return this.props.fechaBaja ? new Date(this.props.fechaBaja) : undefined;
  }

  get motivoBaja(): string | undefined {
    return this.props.motivoBaja;
  }

  get estado(): EstadoBicicleta {
    return this.props.estado;
  }

  get estacionActualId(): string | undefined {
    const ultima = this.props.estancias.at(-1);

    return ultima?.estaAbierta() ? ultima.estacionId : undefined;
  }
  /** Historial de estaciones por las que ha pasado, de la más antigua a la actual. */
  get estancias(): readonly EstanciaBicicleta[] {
    return this.props.estancias;
  }
}
