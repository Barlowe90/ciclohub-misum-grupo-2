import { IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class RegistrarBicicletaDto {
  @IsUUID()
  estacionId!: string;

  @IsString()
  @Matches(/\S/)
  @Matches(/^\P{Cc}*$/u, {
    message: 'codigo no puede contener caracteres de control',
  })
  @MaxLength(255)
  codigo!: string;

  @IsString()
  @Matches(/\S/)
  @Matches(/^\P{Cc}*$/u, {
    message: 'modelo no puede contener caracteres de control',
  })
  @MaxLength(255)
  modelo!: string;
}
