import { AggregateRoot } from './aggregate-root';
import { DomainEvent } from './domain-event';

class AlgoOcurrido extends DomainEvent {
  readonly nombre = 'test.algo-ocurrido';

  constructor(agregadoId: string, ocurridoEn: Date) {
    super(agregadoId, ocurridoEn);
  }
}

class AgregadoDePrueba extends AggregateRoot {
  hacerAlgo(): void {
    this.registrar(new AlgoOcurrido('a-1', new Date('2026-12-16T10:00:00Z')));
  }
}

describe('AggregateRoot', () => {
  it('acumula los eventos y los vacía al extraerlos', () => {
    const agregado = new AgregadoDePrueba();
    agregado.hacerAlgo();
    agregado.hacerAlgo();

    const eventos = agregado.extraerEventos();

    expect(eventos).toHaveLength(2);
    expect(eventos[0].nombre).toBe('test.algo-ocurrido');
    expect(eventos[0].agregadoId).toBe('a-1');
    expect(agregado.extraerEventos()).toHaveLength(0);
  });
});
