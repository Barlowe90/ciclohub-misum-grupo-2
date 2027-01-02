import { KafkaModule } from '@app/kafka';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdministradoresModule } from './administradores/administradores.module';
import { GestoresModule } from './gestores/gestores.module';
import { CodigosActivacionModule } from './codigos-activacion/codigos-activacion.module';
import { ClientesModule } from './clientes/clientes.module';
import { OperariosModule } from './operarios/operarios.module';
import { UsuariosController } from './usuarios.controller';
import { UsuariosService } from './usuarios.service';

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
    KafkaModule.registrar('usuarios'),
    AdministradoresModule,
    GestoresModule,
    CodigosActivacionModule,
    ClientesModule,
    OperariosModule,
  ],
  controllers: [UsuariosController],
  providers: [UsuariosService],
})
export class UsuariosModule {}
