import {
  AggregateRoot,
  Either,
  left,
  right,
  textoObligatorio,
  TransicionInvalidaError,
} from '@app/shared-kernel';
import { ErrorIniciarSuscripcion, Suscripcion } from '../entities/suscripcion';
import { EstadoGestor } from '../enums/estado-gestor';
import { LIMITES_PLAN, LimitesPlan, PlanSuscripcion } from '../enums/plan-suscripcion';
import { TipoGestor } from '../enums/tipo-gestor';
import { CifInvalidoError } from '../errors/gestor.errors';
import { GestorActivado, GestorDadoDeBaja, GestorRegistrado } from '../events/gestor.events';
import { PoliticaUso } from '../value-objects/politica-uso';

const FORMATO_CIF = /^[A-Z]\d{7}[A-Z0-9]$/;

export type ErrorActivacionGestor = TransicionInvalidaError | ErrorIniciarSuscripcion;

export interface GestorProps {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  estado: EstadoGestor;
  suscripcion: Suscripcion | null;
  politicaUso: PoliticaUso;
  fechaBaja?: Date;
}

export interface RegistrarGestorDatos {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  politicaUso: PoliticaUso;
}

/** Organismo que contrata CicloHub (ayuntamiento, entidad urbanística…). */
export class Gestor extends AggregateRoot {
  private constructor(private readonly props: GestorProps) {
    super();
  }

  static registrar(datos: RegistrarGestorDatos, ahora: Date = new Date()): Gestor {
    const cif = textoObligatorio(datos.cif, 'cif').toUpperCase();
    if (!FORMATO_CIF.test(cif)) {
      throw new CifInvalidoError(cif);
    }
    const gestor = new Gestor({
      id: textoObligatorio(datos.id, 'id'),
      nombre: textoObligatorio(datos.nombre, 'nombre'),
      cif,
      tipo: datos.tipo,
      estado: EstadoGestor.PENDIENTE,
      suscripcion: null,
      politicaUso: datos.politicaUso,
    });
    gestor.registrar(new GestorRegistrado(gestor.id, ahora));
    return gestor;
  }

  activar(
    plan: PlanSuscripcion,
    suscripcionId: string,
    ahora: Date,
  ): Either<ErrorActivacionGestor, void> {
    if (this.estado !== EstadoGestor.PENDIENTE) {
      return left(new TransicionInvalidaError('Gestor', this.estado, 'activar'));
    }

    const suscripcion = Suscripcion.iniciar(suscripcionId, plan, ahora);
    if (suscripcion.isLeft()) {
      return left(suscripcion.value);
    }

    this.props.suscripcion = suscripcion.value;
    this.props.estado = EstadoGestor.ACTIVO;
    this.registrar(new GestorActivado(this.id, ahora, plan, this.politicaUso));
    return right(undefined);
  }

  darDeBaja(ahora: Date): Either<TransicionInvalidaError, void> {
    if (this.estado === EstadoGestor.BAJA) {
      return left(new TransicionInvalidaError('Gestor', this.estado, 'dar de baja'));
    }

    this.props.suscripcion?.cancelar(ahora);
    this.props.estado = EstadoGestor.BAJA;
    this.props.fechaBaja = ahora;
    this.registrar(new GestorDadoDeBaja(this.id, ahora));
    return right(undefined);
  }

  static reconstruir(props: GestorProps): Gestor {
    return new Gestor({ ...props });
  }

  get id(): string {
    return this.props.id;
  }

  get nombre(): string {
    return this.props.nombre;
  }

  get cif(): string {
    return this.props.cif;
  }

  get tipo(): TipoGestor {
    return this.props.tipo;
  }

  get estado(): EstadoGestor {
    return this.props.estado;
  }

  get suscripcion(): Suscripcion | null {
    return this.props.suscripcion;
  }

  get politicaUso(): PoliticaUso {
    return this.props.politicaUso;
  }

  get fechaBaja(): Date | undefined {
    return this.props.fechaBaja;
  }

  estaActivo(): boolean {
    return this.props.estado === EstadoGestor.ACTIVO;
  }

  /** Límites del plan vigente; `null` si no tiene límites (Premium). */
  limites(): LimitesPlan | null {
    if (!this.props.suscripcion) {
      throw new TransicionInvalidaError('Gestor', this.estado, 'consultar límites sin plan');
    }
    return LIMITES_PLAN[this.props.suscripcion.plan];
  }
}
