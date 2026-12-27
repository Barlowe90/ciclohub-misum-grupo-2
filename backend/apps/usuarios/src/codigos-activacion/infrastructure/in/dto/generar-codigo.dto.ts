import { IsEmail, MaxLength } from 'class-validator';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';

export class GenerarCodigoDto {
  @IsEmail()
  @MaxLength(LONGITUD_MAXIMA_EMAIL)
  email!: string;
}
