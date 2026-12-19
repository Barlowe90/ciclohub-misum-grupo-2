import { Type } from 'class-transformer';
import {
  IsDefined,
  IsEnum,
  IsObject,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PlanSuscripcion } from '../../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../../domain/enums/tipo-gestor';
import { PoliticaUsoDto } from './politica-uso.dto';

export class ActivarGestorDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(150)
  nombre!: string;

  @IsString()
  @Matches(/\S/)
  cif!: string;

  @IsEnum(TipoGestor)
  tipo!: TipoGestor;

  @IsEnum(PlanSuscripcion)
  plan!: PlanSuscripcion;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => PoliticaUsoDto)
  politicaUso!: PoliticaUsoDto;
}
