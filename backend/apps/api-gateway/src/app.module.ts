import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { FlotaModule } from './flota/flota.module';
import { OperacionesModule } from './operaciones/operaciones.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({
  imports: [UsuariosModule, FlotaModule, OperacionesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
