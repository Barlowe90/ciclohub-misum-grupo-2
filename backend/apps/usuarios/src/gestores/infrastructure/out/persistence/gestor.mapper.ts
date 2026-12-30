import { Periodo } from '@app/shared-kernel';
import { Gestor } from '../../../domain/aggregates/gestor';
import { Suscripcion } from '../../../domain/entities/suscripcion';
import { PoliticaUso } from '../../../domain/value-objects/politica-uso';
import { GestorEntity } from './gestor.entity';

const aDominio = (fila: GestorEntity): Gestor =>
  Gestor.reconstruir({
    id: fila.id,
    nombre: fila.nombre,
    cif: fila.cif,
    tipo: fila.tipo,
    estado: fila.estado,
    suscripcion:
      fila.suscripcion &&
      Suscripcion.reconstruir({
        id: fila.suscripcion.id,
        plan: fila.suscripcion.plan,
        estado: fila.suscripcion.estado,
        vigencia: fila.suscripcion.fin
          ? Periodo.cerrado(fila.suscripcion.inicio, fila.suscripcion.fin)
          : Periodo.abierto(fila.suscripcion.inicio),
      }),
    politicaUso: PoliticaUso.crear({
      limiteDiarioMin: fila.limiteDiarioMin,
      limiteSemanalMin: fila.limiteSemanalMin,
      maxReservaMin: fila.maxReservaMin,
    }),
    fechaBaja: fila.fechaBaja ?? undefined,
  });

const aPersistencia = (gestor: Gestor): GestorEntity => ({
  id: gestor.id,
  nombre: gestor.nombre,
  cif: gestor.cif,
  tipo: gestor.tipo,
  estado: gestor.estado,
  limiteDiarioMin: gestor.politicaUso.limiteDiarioMin,
  limiteSemanalMin: gestor.politicaUso.limiteSemanalMin,
  maxReservaMin: gestor.politicaUso.maxReservaMin,
  fechaBaja: gestor.fechaBaja ?? null,
  suscripcion: gestor.suscripcion && {
    id: gestor.suscripcion.id,
    plan: gestor.suscripcion.plan,
    estado: gestor.suscripcion.estado,
    inicio: gestor.suscripcion.vigencia.inicio,
    fin: gestor.suscripcion.vigencia.fin ?? null,
  },
});

export const GestorMapper = { aDominio, aEntidad: aPersistencia };
