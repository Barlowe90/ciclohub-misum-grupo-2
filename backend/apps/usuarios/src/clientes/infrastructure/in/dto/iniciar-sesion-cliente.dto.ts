import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';

export class IniciarSesionClienteDto {
  @IsEmail()
  @MaxLength(LONGITUD_MAXIMA_EMAIL)
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}
