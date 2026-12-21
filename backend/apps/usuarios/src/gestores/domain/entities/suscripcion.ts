import { Periodo, textoObligatorio, TransicionInvalidaError } from '@app/shared-kernel';
import { EstadoSuscripcion } from '../enums/estado-suscripcion';
import { PlanSuscripcion } from '../enums/plan-suscripcion';
import { PlanInvalidoError } from '../errors/gestor.errors';

export interface SuscripcionProps {
  id: string;
  plan: PlanSuscripcion;
  vigencia: Periodo;
  estado: EstadoSuscripcion;
}

/** Entidad interna de Gestor. */
export class Suscripcion {
  private constructor(private readonly props: SuscripcionProps) {}

  static iniciar(id: string, plan: PlanSuscripcion, ahora: Date): Suscripcion {
    if (plan !== PlanSuscripcion.BASICO && plan !== PlanSuscripcion.PREMIUM) {
      throw new PlanInvalidoError();
    }

    return new Suscripcion({
      id: textoObligatorio(id, 'suscripcionId'),
      plan,
      vigencia: Periodo.abierto(ahora),
      estado: EstadoSuscripcion.ACTIVA,
    });
  }

  static reconstruir(props: SuscripcionProps): Suscripcion {
    return new Suscripcion({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get plan(): PlanSuscripcion {
    return this.props.plan;
  }

  get vigencia(): Periodo {
    return this.props.vigencia;
  }

  get estado(): EstadoSuscripcion {
    return this.props.estado;
  }

  estaActiva(): boolean {
    return this.props.estado === EstadoSuscripcion.ACTIVA;
  }

  cancelar(ahora: Date): void {
    this.finalizar(EstadoSuscripcion.CANCELADA, 'cancelar', ahora);
  }

  expirar(ahora: Date): void {
    this.finalizar(EstadoSuscripcion.EXPIRADA, 'expirar', ahora);
  }

  private finalizar(estado: EstadoSuscripcion, operacion: string, ahora: Date): void {
    if (!this.estaActiva()) {
      throw new TransicionInvalidaError('Suscripcion', this.props.estado, operacion);
    }
    this.props.vigencia = this.props.vigencia.cerrar(ahora);
    this.props.estado = estado;
  }
}
