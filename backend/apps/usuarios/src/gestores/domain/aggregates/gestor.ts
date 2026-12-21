import { AggregateRoot, textoObligatorio, TransicionInvalidaError } from '@app/shared-kernel';
import { Suscripcion } from '../entities/suscripcion';
import { EstadoGestor } from '../enums/estado-gestor';
import { LIMITES_PLAN, LimitesPlan, PlanSuscripcion } from '../enums/plan-suscripcion';
import { TipoGestor } from '../enums/tipo-gestor';
import {
  CifInvalidoError,
  MismoPlanError,
  SuscripcionActivaExistenteError,
} from '../errors/gestor.errors';
import {
  GestorActivado,
  GestorDadoDeBaja,
  GestorReactivado,
  GestorRegistrado,
  GestorSuspendido,
  PlanContratado,
  PoliticaUsoActualizada,
} from '../events/gestor.events';
import { PoliticaUso } from '../value-objects/politica-uso';

const FORMATO_CIF = /^[A-Z]\d{7}[A-Z0-9]$/;

export interface GestorProps {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  estado: EstadoGestor;
  suscripcion: Suscripcion | null;
  politicaUso: PoliticaUso;
}

export interface RegistrarGestorDatos {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  politicaUso: PoliticaUso;
}

const { PENDIENTE, ACTIVO, SUSPENDIDO, BAJA } = EstadoGestor;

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
      estado: PENDIENTE,
      suscripcion: null,
      politicaUso: datos.politicaUso,
    });
    gestor.registrar(new GestorRegistrado(gestor.id, ahora));
    return gestor;
  }

  activar(plan: PlanSuscripcion, suscripcionId: string, ahora: Date): void {
    this.exigirEstado([PENDIENTE], 'activar');
    const suscripcion = Suscripcion.iniciar(suscripcionId, plan, ahora);
    this.props.suscripcion = suscripcion;
    this.props.estado = ACTIVO;
    this.registrar(new GestorActivado(this.id, ahora, plan, this.politicaUso));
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

  estaActivo(): boolean {
    return this.props.estado === ACTIVO;
  }

  /** Límites del plan vigente; `null` si no tiene límites (Premium). */
  limites(): LimitesPlan | null {
    if (!this.props.suscripcion) {
      throw new TransicionInvalidaError('Gestor', this.estado, 'consultar límites sin plan');
    }
    return LIMITES_PLAN[this.props.suscripcion.plan];
  }

  private exigirEstado(permitidos: EstadoGestor[], operacion: string): void {
    if (!permitidos.includes(this.props.estado)) {
      throw new TransicionInvalidaError('Gestor', this.props.estado, operacion);
    }
  }
}
