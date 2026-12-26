import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { CodigoActivacion } from '../../../domain/aggregates/codigo-activacion';
import { CodigoActivacionRepository } from '../../../domain/repositories/codigo-activacion.repository';
import { CodigoActivacionEntity } from './codigo-activacion.entity';
import { CodigoActivacionMapper } from './codigo-activacion.mapper';
import { LessThan, Repository, MoreThanOrEqual } from 'typeorm';
import { EstadoCodigo } from '../../../domain/enums/estado-codigo';

@Injectable()
export class TypeOrmCodigoActivacionRepository extends CodigoActivacionRepository {
  constructor(
    @InjectRepository(CodigoActivacionEntity)
    private readonly repositorio: Repository<CodigoActivacionEntity>,
  ) {
    super();
  }

  async buscarPorId(id: string): Promise<CodigoActivacion | null> {
    const fila = await this.repositorio.findOneBy({ id });
    return fila ? CodigoActivacionMapper.aDominio(fila) : null;
  }

  async buscarPorHash(codigoHash: string): Promise<CodigoActivacion | null> {
    const fila = await this.repositorio.findOneBy({ codigoHash });
    return fila ? CodigoActivacionMapper.aDominio(fila) : null;
  }

  async guardar(codigo: CodigoActivacion): Promise<void> {
    await this.repositorio.save(CodigoActivacionMapper.aEntidad(codigo));
  }

  /** Método para anular los códigos anteriores enviados por un gestor a un mismo usuario */
  async anularAnteriores(nuevo: CodigoActivacion): Promise<void> {
    await this.repositorio.update(
      {
        gestorId: nuevo.gestorId,
        email: nuevo.email.valor,
        estado: EstadoCodigo.EMITIDO,
        validoDesde: LessThan(nuevo.validez.inicio),
      },
      { estado: EstadoCodigo.REVOCADO },
    );
  }

  async buscarPendientes(gestorId: string, ahora: Date): Promise<CodigoActivacion[]> {
    const filas = await this.repositorio.find({
      where: { gestorId, estado: EstadoCodigo.EMITIDO, validoHasta: MoreThanOrEqual(ahora) },
      order: { validoDesde: 'DESC' },
    });
    return filas.map((fila) => CodigoActivacionMapper.aDominio(fila));
  }
}
