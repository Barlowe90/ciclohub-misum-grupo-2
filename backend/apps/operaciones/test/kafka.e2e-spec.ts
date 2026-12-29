import { brokersKafka, KafkaModule } from '@app/kafka';
import { DomainEvent, EventBus } from '@app/shared-kernel';
import { Controller, INestApplication } from '@nestjs/common';
import { EventPattern, MicroserviceOptions, Payload, Transport } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import { Kafka } from 'kafkajs';
import { randomUUID } from 'node:crypto';

const MICROSERVICIO = `prueba-${randomUUID()}`;
const recibir = jest.fn();

class EventoDePrueba extends DomainEvent {
  readonly nombre = 'prueba.creada';

  constructor(readonly texto: string) {
    super('agregado-1', new Date('2026-12-29T10:00:00.000Z'));
  }
}

@Controller()
class ConsumidorDePrueba {
  @EventPattern(`${MICROSERVICIO}-events`)
  async recibir(@Payload() mensaje: unknown): Promise<void> {
    await recibir(mensaje);
  }
}

/** Se ejecuta contra el Kafka indicado por KAFKA_BROKERS. */
describe('Kafka (integración)', () => {
  let app: INestApplication;

  const esperarLlamadas = async (veces: number): Promise<void> => {
    while (recibir.mock.calls.length < veces) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  };

  beforeAll(async () => {
    const admin = new Kafka({ brokers: brokersKafka() }).admin();
    await admin.connect();
    await admin.createTopics({ topics: [{ topic: `${MICROSERVICIO}-events` }] });
    await admin.disconnect();

    const modulo = await Test.createTestingModule({
      imports: [KafkaModule.registrar(MICROSERVICIO)],
      controllers: [ConsumidorDePrueba],
    }).compile();
    app = modulo.createNestApplication();
    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.KAFKA,
      options: {
        client: { brokers: brokersKafka() },
        consumer: { groupId: MICROSERVICIO },
        subscribe: { fromBeginning: true },
      },
    });
    await app.startAllMicroservices();
    await app.init();
  }, 60000);

  beforeEach(() => {
    recibir.mockReset();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('entrega al consumidor el evento publicado', async () => {
    await app.get(EventBus).publicar([new EventoDePrueba('hola')]);

    await esperarLlamadas(1);
    expect(recibir).toHaveBeenCalledWith({
      event: 'prueba.creada',
      data: {
        nombre: 'prueba.creada',
        texto: 'hola',
        agregadoId: 'agregado-1',
        ocurridoEn: '2026-12-29T10:00:00.000Z',
      },
    });
  }, 30000);

  it('vuelve a entregar el evento si el consumidor falla', async () => {
    recibir.mockRejectedValueOnce(new Error('base de datos caída'));

    await app.get(EventBus).publicar([new EventoDePrueba('hola')]);

    await esperarLlamadas(2);
    expect(recibir.mock.calls[1]).toEqual(recibir.mock.calls[0]);
  }, 30000);
});
