import { Either, left, right } from '@app/shared-kernel';
import {
  AlquilerActivoError,
  ErrorAlquilerNoPermitido,
  LimiteUsoSuperadoError,
  UsuarioBloqueadoError,
} from '../errors/alquiler.errors';
import { LimitesUso } from '../value-objects/limites-uso';

export interface CuentaUsuarioProps {
  usuarioId: string;
  bloqueado: boolean;
  alquilerActivoId?: string;
  usoDiarioMin: number;
  usoSemanalMin: number;
}

/** Informacion del usuario que tiene el microservicio de alquileres */
export class CuentaUsuario {
  private constructor(private readonly props: CuentaUsuarioProps) {}

  static reconstruir(props: CuentaUsuarioProps): CuentaUsuario {
    return new CuentaUsuario({ ...props });
  }

  get usuarioId(): string {
    return this.props.usuarioId;
  }

  comprobarNuevoAlquiler(limites: LimitesUso): Either<ErrorAlquilerNoPermitido, void> {
    if (this.props.bloqueado) {
      return left(new UsuarioBloqueadoError());
    }
    if (this.props.alquilerActivoId) {
      return left(new AlquilerActivoError());
    }
    if (this.props.usoDiarioMin >= limites.limiteDiarioMin) {
      return left(new LimiteUsoSuperadoError('diario'));
    }
    if (this.props.usoSemanalMin >= limites.limiteSemanalMin) {
      return left(new LimiteUsoSuperadoError('semanal'));
    }
    return right(undefined);
  }
}
