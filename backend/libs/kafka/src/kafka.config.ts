/** Brokers del docker-compose vistos desde fuera de Docker. */
const BROKERS_LOCALES = 'localhost:29092,localhost:39092,localhost:49092';

export const brokersKafka = (): string[] =>
  (process.env.KAFKA_BROKERS ?? BROKERS_LOCALES).split(',');
