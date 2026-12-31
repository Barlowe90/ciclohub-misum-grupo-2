import { IsEmail, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';
import { LONGITUD_MAXIMA_NOMBRE } from '../../../domain/aggregates/operario';

export class AltaOperarioDto {
  /** Con algún carácter visible y sin caracteres de control. */
  @IsString()
  @Matches(/\S/)
  @Matches(/^\P{Cc}*$/u)
  @MaxLength(LONGITUD_MAXIMA_NOMBRE)
  nombre!: string;

  @IsEmail()
  @MaxLength(LONGITUD_MAXIMA_EMAIL)
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(100)
  password!: string;
}
