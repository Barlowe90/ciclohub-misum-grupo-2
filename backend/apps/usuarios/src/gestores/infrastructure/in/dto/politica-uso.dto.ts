import { IsInt, Max, Min } from 'class-validator';

const MAX_ENTERO_POSTGRES = 2_147_483_647;

export class PoliticaUsoDto {
  @IsInt()
  @Min(1)
  @Max(MAX_ENTERO_POSTGRES)
  limiteDiarioMin!: number;

  @IsInt()
  @Min(1)
  @Max(MAX_ENTERO_POSTGRES)
  limiteSemanalMin!: number;

  @IsInt()
  @Min(1)
  @Max(MAX_ENTERO_POSTGRES)
  maxReservaMin!: number;
}
