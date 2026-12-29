import { Either, left, right } from '@app/shared-kernel';
import { LIMITES_ESTACIONES, LIMITES_BICICLETAS, PlanSuscripcion } from '../enums/plan-suscripcion';
import {
  CapacidadNoPermitidaError,
  GestorNoActivoError,
  LimiteBicicletasSuperadoError,
  LimiteEstacionesSuperadoError,
} from '../errors/gestor-flota.errors';

export type ErrorAltaNoPermitida =
  GestorNoActivoError | LimiteEstacionesSuperadoError | CapacidadNoPermitidaError;

export interface GestorFlotaProps {
  id: string;
  plan: PlanSuscripcion;
  activo: boolean;
}

export type ErrorAltaBicicletaNoPermitida = GestorNoActivoError | LimiteBicicletasSuperadoError;

/**
 * Copia local de los datos del gestor que flota necesita para aplicar los
 * límites de su plan. El dueño de estos datos es el microservicio de usuarios.
 */
export class GestorFlota {
  private constructor(private readonly props: GestorFlotaProps) {}

  static reconstruir(props: GestorFlotaProps): GestorFlota {
    return new GestorFlota({ ...props });
  }

  /** Comprueba si puede dar de alta otra estación con esa capacidad. */
  comprobarAltaEstacion(
    capacidad: number,
    estacionesActuales: number,
  ): Either<ErrorAltaNoPermitida, void> {
    if (!this.activo) {
      return left(new GestorNoActivoError(this.id));
    }

    const limites = LIMITES_ESTACIONES[this.plan];
    if (!limites) {
      return right(undefined);
    }
    if (estacionesActuales >= limites.maxEstaciones) {
      return left(new LimiteEstacionesSuperadoError(limites.maxEstaciones));
    }
    if (capacidad !== limites.anclajesPorEstacion) {
      return left(new CapacidadNoPermitidaError(limites.anclajesPorEstacion));
    }
    return right(undefined);
  }

  comprobarAltaBicicleta(bicicletasActuales: number): Either<ErrorAltaBicicletaNoPermitida, void> {
    if (!this.activo) {
      return left(new GestorNoActivoError(this.id));
    }

    const maximo = LIMITES_BICICLETAS[this.plan];

    if (maximo !== null && bicicletasActuales >= maximo) {
      return left(new LimiteBicicletasSuperadoError(maximo));
    }

    return right(undefined);
  }

  get id(): string {
    return this.props.id;
  }

  get plan(): PlanSuscripcion {
    return this.props.plan;
  }

  get activo(): boolean {
    return this.props.activo;
  }
}
