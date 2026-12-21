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
  suscripcion: Suscripcion;
  politicaUso: PoliticaUso;
}

export interface RegistrarGestorDatos {
  id: string;
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  plan: PlanSuscripcion;
  suscripcionId: string;
  politicaUso: PoliticaUso;
}

const { ACTIVO, SUSPENDIDO, BAJA } = EstadoGestor;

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
      estado: ACTIVO,
      suscripcion: Suscripcion.iniciar(datos.suscripcionId, datos.plan, ahora),
      politicaUso: datos.politicaUso,
    });
    gestor.registrar(new GestorRegistrado(gestor.id, ahora, datos.plan, datos.politicaUso));
    return gestor;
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

  get suscripcion(): Suscripcion {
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
    return LIMITES_PLAN[this.props.suscripcion.plan];
  }

  /** Contrata un plan cuando la suscripción anterior ha expirado o se canceló. */
  contratarPlan(plan: PlanSuscripcion, suscripcionId: string, ahora: Date = new Date()): void {
    this.exigirEstado([ACTIVO], 'contratar un plan');
    if (this.props.suscripcion.estaActiva()) {
      throw new SuscripcionActivaExistenteError(this.id);
    }
    this.props.suscripcion = Suscripcion.iniciar(suscripcionId, plan, ahora);
    this.registrar(new PlanContratado(this.id, ahora, plan));
  }

  /**
   * Cambia de plan cerrando la suscripción actual. Antes de pasar a Básico, la
   * capa de aplicación debe comprobar en flota que no se superan sus límites.
   */
  cambiarPlan(plan: PlanSuscripcion, suscripcionId: string, ahora: Date = new Date()): void {
    this.exigirEstado([ACTIVO], 'cambiar de plan');
    if (this.props.suscripcion.estaActiva() && this.props.suscripcion.plan === plan) {
      throw new MismoPlanError(plan);
    }
    if (this.props.suscripcion.estaActiva()) {
      this.props.suscripcion.cancelar(ahora);
    }
    this.props.suscripcion = Suscripcion.iniciar(suscripcionId, plan, ahora);
    this.registrar(new PlanContratado(this.id, ahora, plan));
  }

  actualizarPolitica(politica: PoliticaUso, ahora: Date = new Date()): void {
    this.exigirEstado([ACTIVO, SUSPENDIDO], 'actualizar la política de uso');
    this.props.politicaUso = politica;
    this.registrar(new PoliticaUsoActualizada(this.id, ahora, politica));
  }

  suspender(ahora: Date = new Date()): void {
    this.exigirEstado([ACTIVO], 'suspender');
    this.props.estado = SUSPENDIDO;
    this.registrar(new GestorSuspendido(this.id, ahora));
  }

  reactivar(ahora: Date = new Date()): void {
    this.exigirEstado([SUSPENDIDO], 'reactivar');
    this.props.estado = ACTIVO;
    this.registrar(new GestorReactivado(this.id, ahora));
  }

  darDeBaja(ahora: Date = new Date()): void {
    this.exigirEstado([ACTIVO, SUSPENDIDO], 'dar de baja');
    if (this.props.suscripcion.estaActiva()) {
      this.props.suscripcion.cancelar(ahora);
    }
    this.props.estado = BAJA;
    this.registrar(new GestorDadoDeBaja(this.id, ahora));
  }

  private exigirEstado(permitidos: EstadoGestor[], operacion: string): void {
    if (!permitidos.includes(this.props.estado)) {
      throw new TransicionInvalidaError('Gestor', this.props.estado, operacion);
    }
  }
}
