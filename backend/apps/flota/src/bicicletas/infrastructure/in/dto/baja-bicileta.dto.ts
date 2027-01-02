import { IsString, Matches, MaxLength } from 'class-validator';

export class BajaBicicletaDto {
  @IsString()
  @Matches(/\S/, { message: 'El motivo de baja es obligatorio' })
  @MaxLength(255)
  motivo!: string;
}
