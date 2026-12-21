import { Periodo, textoObligatorio } from '@app/shared-kernel';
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
}
