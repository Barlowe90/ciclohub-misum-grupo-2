import { Type } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsObject, IsString, MaxLength, ValidateNested } from 'class-validator';
import { CrearGestorCommand } from '../../../application/commands/crear-gestor.command';
import { TipoGestor } from '../../../domain/enums/tipo-gestor';
import { PoliticaUsoDto } from './politica-uso.dto';

export class CrearGestorDto implements CrearGestorCommand {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  nombre!: string;

  @IsString()
  @IsNotEmpty()
  cif!: string;

  @IsEnum(TipoGestor)
  tipo!: TipoGestor;

  @IsObject()
  @ValidateNested()
  @Type(() => PoliticaUsoDto)
  politicaUso!: PoliticaUsoDto;
}
