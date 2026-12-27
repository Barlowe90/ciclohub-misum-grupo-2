import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { LONGITUD_MAXIMA_EMAIL } from '../../../../shared/domain/value-objects/email';

export class ListarClientesDto {
  /** Sin caracteres de control: PostgreSQL no admite el carácter nulo. */
  @IsOptional()
  @IsString()
  @Matches(/^\P{Cc}*$/u)
  @MaxLength(LONGITUD_MAXIMA_EMAIL)
  busqueda?: string;
}
