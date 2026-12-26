import { Email } from '../../../../shared/domain/value-objects/email';
import { CodigoActivacion } from '../../../domain/aggregates/codigo-activacion';
import { EstadoCodigo } from '../../../domain/enums/estado-codigo';
import { CodigoActivacionMapper } from './codigo-activacion.mapper';

const emitido = (): CodigoActivacion =>
  CodigoActivacion.emitir(
    {
      id: '0b6f1c2d-3e4f-4a5b-8c6d-7e8f9a0b1c2d',
      gestorId: '5b9f2c1e-8d3a-4f6b-9c2d-1a2b3c4d5e6f',
      email: Email.crear('ana@ejemplo.com'),
      codigoHash: 'a'.repeat(64),
      validoHasta: new Date('2026-12-24T10:00:00Z'),
    },
    new Date('2026-12-17T10:00:00Z'),
  );

describe('CodigoActivacionMapper', () => {
  it('convierte un código en una fila y la fila de vuelta en el mismo código', () => {
    const codigo = emitido();

    const fila = CodigoActivacionMapper.aEntidad(codigo);
    const reconstruido = CodigoActivacionMapper.aDominio(fila);

    expect(fila.validoDesde).toEqual(new Date('2026-12-17T10:00:00Z'));
    expect(fila.validoHasta).toEqual(new Date('2026-12-24T10:00:00Z'));
    expect(fila.usadoPor).toBeNull();
    expect(reconstruido.estado).toBe(EstadoCodigo.EMITIDO);
    expect(reconstruido.gestorId).toBe(codigo.gestorId);
    expect(fila.email).toBe('ana@ejemplo.com');
    expect(reconstruido.email.equals(codigo.email)).toBe(true);
    expect(reconstruido.validez.equals(codigo.validez)).toBe(true);
    expect(reconstruido.usadoPor).toBeUndefined();
  });

  it('conserva quién canjeó un código usado', () => {
    const codigo = emitido();
    codigo.canjear('9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a', new Date('2026-12-18T10:00:00Z'));

    const reconstruido = CodigoActivacionMapper.aDominio(CodigoActivacionMapper.aEntidad(codigo));

    expect(reconstruido.estado).toBe(EstadoCodigo.USADO);
    expect(reconstruido.usadoPor).toBe('9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a');
  });
});
