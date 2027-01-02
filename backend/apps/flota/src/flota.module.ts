import { KafkaModule } from '@app/kafka';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EstacionesModule } from './estaciones/estaciones.module';
import { FlotaController } from './flota.controller';
import { FlotaService } from './flota.service';
import { GestoresModule } from './gestores/gestores.module';
import { BicicletasModule } from './bicicletas/bicicletas.module';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USERNAME,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        autoLoadEntities: true,
        synchronize: process.env.DB_SYNCHRONIZE === 'true',
      }),
    }),
    KafkaModule.registrar('flota'),
    GestoresModule,
    EstacionesModule,
    BicicletasModule,
  ],
  controllers: [FlotaController],
  providers: [FlotaService],
})
export class FlotaModule {}
