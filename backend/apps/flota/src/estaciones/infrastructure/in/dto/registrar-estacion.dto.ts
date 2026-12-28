import { IsInt, IsNumber, IsString, Matches, Max, MaxLength } from 'class-validator';

/** Tope técnico: cada punto de anclaje es una fila en la base de datos. */
export const CAPACIDAD_MAXIMA = 1000;

/** Formato de la petición. Los rangos y los límites del plan los valida el dominio. */
export class RegistrarEstacionDto {
  @IsString()
  @Matches(/\S/)
  @Matches(/^\P{Cc}*$/u, { message: 'direccion no puede contener caracteres de control' })
  @MaxLength(255)
  direccion!: string;

  @IsNumber()
  lat!: number;

  @IsNumber()
  lon!: number;

  @IsInt()
  @Max(CAPACIDAD_MAXIMA)
  capacidad!: number;
}
