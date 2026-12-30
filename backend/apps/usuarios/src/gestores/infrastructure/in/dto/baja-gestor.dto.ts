import { IsUUID } from 'class-validator';

export class BajaGestorDto {
  @IsUUID()
  gestorId!: string;
}
