import { Periodo } from '@app/shared-kernel';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Gestor } from '../../../domain/aggregates/gestor';
import { Suscripcion } from '../../../domain/entities/suscripcion';
import { GestorYaRegistradoError } from '../../../domain/errors/gestor.errors';
import { GestorRepository } from '../../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../../domain/value-objects/politica-uso';
import { GestorEntity } from './gestor.entity';

@Injectable()
export class TypeOrmGestorRepository extends GestorRepository {
  constructor(
    @InjectRepository(GestorEntity)
    private readonly repositorio: Repository<GestorEntity>,
  ) {
    super();
  }

  async buscarPorId(id: string): Promise<Gestor | null> {
    const fila = await this.repositorio.findOne({
      where: { id },
      relations: { suscripcion: true },
    });

    return fila ? aDominio(fila) : null;
  }

  async buscarPorCif(cif: string): Promise<Gestor | null> {
    const fila = await this.repositorio.findOne({
      where: { cif },
      relations: { suscripcion: true },
    });

    return fila ? aDominio(fila) : null;
  }

  async guardar(gestor: Gestor): Promise<void> {
    try {
      await this.repositorio.save(aPersistencia(gestor));
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const detalle = error.driverError as {
          code?: string;
          constraint?: string;
        };

        if (detalle.code === '23505' && detalle.constraint === 'UQ_gestores_cif') {
          throw new GestorYaRegistradoError(gestor.cif);
        }
      }

      throw error;
    }
  }
}

const aDominio = (fila: GestorEntity): Gestor =>
  Gestor.reconstruir({
    id: fila.id,
    nombre: fila.nombre,
    cif: fila.cif,
    tipo: fila.tipo,
    estado: fila.estado,
    suscripcion: Suscripcion.reconstruir({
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
  suscripcion: {
    id: gestor.suscripcion.id,
    plan: gestor.suscripcion.plan,
    estado: gestor.suscripcion.estado,
    inicio: gestor.suscripcion.vigencia.inicio,
    fin: gestor.suscripcion.vigencia.fin ?? null,
  },
});
