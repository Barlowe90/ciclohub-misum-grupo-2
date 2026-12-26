import { Module } from '@nestjs/common';
import { UsuariosClient } from './usuarios.client';
import { UsuariosController } from './usuarios.controller';

@Module({
  controllers: [UsuariosController],
  providers: [UsuariosClient],
})
export class UsuariosModule {}
