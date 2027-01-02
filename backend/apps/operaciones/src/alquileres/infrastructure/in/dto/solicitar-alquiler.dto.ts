import { IsUUID } from 'class-validator';

export class SolicitarAlquilerDto {
  @IsUUID()
  bicicletaId!: string;
}
