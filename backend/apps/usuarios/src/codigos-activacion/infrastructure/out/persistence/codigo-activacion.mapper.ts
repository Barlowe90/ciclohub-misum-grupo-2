import { Periodo } from '@app/shared-kernel';
import { CodigoActivacion } from '../../../domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../domain/enums/estado-codigo';
import { CodigoActivacionEntity } from './codigo-activacion.entity';
import { Email } from '../../../../shared/domain/value-objects/email';

export const CodigoActivacionMapper = {
  aDominio(fila: CodigoActivacionEntity): CodigoActivacion {
    return CodigoActivacion.reconstruir({
      id: fila.id,
      gestorId: fila.gestorId,
      email: Email.crear(fila.email),
      codigoHash: fila.codigoHash,
      validez: Periodo.cerrado(fila.validoDesde, fila.validoHasta),
      estado: fila.estado as EstadoCodigo,
      usadoPor: fila.usadoPor ?? undefined,
    });
  },

  aEntidad(codigo: CodigoActivacion): CodigoActivacionEntity {
    const fila = new CodigoActivacionEntity();
    fila.id = codigo.id;
    fila.gestorId = codigo.gestorId;
    fila.email = codigo.email.valor;
    fila.codigoHash = codigo.codigoHash;
    fila.validoDesde = codigo.validez.inicio;
    fila.validoHasta = codigo.validez.fin as Date;
    fila.estado = codigo.estado;
    fila.usadoPor = codigo.usadoPor ?? null;
    return fila;
  },
};
