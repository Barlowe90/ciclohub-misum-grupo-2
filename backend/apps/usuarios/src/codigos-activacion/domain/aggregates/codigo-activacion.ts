import {
  AggregateRoot,
  Periodo,
  textoObligatorio,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { EstadoCodigo } from '../enums/estado-codigo';
import {
  CodigoAunValidoError,
  CodigoFueraDeValidezError,
} from '../errors/codigo-activacion.errors';
import {
  CodigoActivacionCanjeado,
  CodigoActivacionEmitido,
  CodigoActivacionRevocado,
} from '../events/codigo-activacion.events';
import { Email } from '../../../shared/domain/value-objects/email';

export interface CodigoActivacionProps {
  id: string;
  gestorId: string;
  /** Usuario autorizado por el gestor, a quien se envía el código. */
  email: Email;
  /** Hash del código en claro. */
  codigoHash: string;
  validez: Periodo;
  estado: EstadoCodigo;
  usadoPor?: string;
}

export interface EmitirCodigoDatos {
  id: string;
  gestorId: string;
  /** Usuario autorizado por el gestor, a quien se envía el código. */
  email: Email;
  /** Hash del código en claro. */
  codigoHash: string;
  validoHasta: Date;
}

const { EMITIDO, USADO, REVOCADO, EXPIRADO } = EstadoCodigo;

/**
 * Código que CicloHub entrega al gestor tras aceptar la solicitud de alta de
 * un usuario. Se puede canjear una sola vez y dentro de su validez.
 */
export class CodigoActivacion extends AggregateRoot {
  private constructor(private props: CodigoActivacionProps) {
    super();
  }

  /** Crea un código nuevo y lo pone en EMITIDO, posteriormente registra el evento */
  static emitir(datos: EmitirCodigoDatos, ahora: Date = new Date()): CodigoActivacion {
    const codigo = new CodigoActivacion({
      id: textoObligatorio(datos.id, 'id'),
      gestorId: textoObligatorio(datos.gestorId, 'gestorId'),
      email: datos.email,
      codigoHash: textoObligatorio(datos.codigoHash, 'codigoHash'),
      validez: Periodo.cerrado(ahora, datos.validoHasta),
      estado: EMITIDO,
    });
    codigo.registrar(
      new CodigoActivacionEmitido(codigo.id, ahora, codigo.gestorId, datos.validoHasta),
    );
    return codigo;
  }

  static reconstruir(props: CodigoActivacionProps): CodigoActivacion {
    return new CodigoActivacion({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get gestorId(): string {
    return this.props.gestorId;
  }

  get email(): Email {
    return this.props.email;
  }

  get codigoHash(): string {
    return this.props.codigoHash;
  }

  get validez(): Periodo {
    return this.props.validez;
  }

  get estado(): EstadoCodigo {
    return this.props.estado;
  }

  get usadoPor(): string | undefined {
    return this.props.usadoPor;
  }

  /** Fecha y estado válidos. */
  puedeCanjearse(ahora: Date = new Date()): boolean {
    return this.props.estado === EMITIDO && this.props.validez.contiene(ahora);
  }

  /** Al registrar cambiamos de estado. */
  canjear(clienteId: string, ahora: Date = new Date()): void {
    this.exigirEstado([EMITIDO], 'canjear');
    if (!this.props.validez.contiene(ahora)) {
      throw new CodigoFueraDeValidezError(this.id);
    }
    this.props.usadoPor = textoObligatorio(clienteId, 'clienteId');
    this.props.estado = USADO;
    this.registrar(new CodigoActivacionCanjeado(this.id, ahora, this.props.usadoPor));
  }

  revocar(ahora: Date = new Date()): void {
    this.exigirEstado([EMITIDO], 'revocar');
    this.props.estado = REVOCADO;
    this.registrar(new CodigoActivacionRevocado(this.id, ahora));
  }

  /** Lo invoca un proceso programado para los códigos que no se usaron a tiempo. */
  expirar(ahora: Date = new Date()): void {
    this.exigirEstado([EMITIDO], 'expirar');
    if (this.props.validez.contiene(ahora)) {
      throw new CodigoAunValidoError(this.id);
    }
    this.props.estado = EXPIRADO;
  }

  private exigirEstado(permitidos: EstadoCodigo[], operacion: string): void {
    if (!permitidos.includes(this.props.estado)) {
      throw new TransicionInvalidaError('CodigoActivacion', this.props.estado, operacion);
    }
  }
}
