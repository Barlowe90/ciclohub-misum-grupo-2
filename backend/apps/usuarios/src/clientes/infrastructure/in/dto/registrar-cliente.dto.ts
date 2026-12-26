import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';
import {
  LONGITUD_MAXIMA_APELLIDOS,
  LONGITUD_MAXIMA_NOMBRE,
} from '../../../domain/aggregates/cliente';
import { Idioma } from '../../../domain/enums/idioma';

/**
 * Valida la forma de la petición. Las reglas de negocio (formato E.164 del
 * teléfono, fecha no futura...) las comprueba el dominio.
 */
export class RegistrarClienteDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(20)
  codigo!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(LONGITUD_MAXIMA_NOMBRE)
  nombre!: string;

  @IsString()
  @Matches(/\S/)
  @MaxLength(LONGITUD_MAXIMA_APELLIDOS)
  apellidos!: string;

  @IsEmail()
  @MaxLength(LONGITUD_MAXIMA_EMAIL)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password!: string;

  @IsString()
  @Matches(/\S/)
  telefono!: string;

  /** Fecha ISO 8601, por ejemplo `2000-05-01`. */
  @IsDateString({ strict: true })
  fechaNacimiento!: string;

  @IsOptional()
  @IsEnum(Idioma)
  idioma?: Idioma;
}
