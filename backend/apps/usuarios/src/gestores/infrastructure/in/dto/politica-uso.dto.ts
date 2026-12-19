import { IsInt, Min } from 'class-validator';

export class PoliticaUsoDto {
  @IsInt()
  @Min(1)
  limiteDiarioMin!: number;

  @IsInt()
  @Min(1)
  limiteSemanalMin!: number;

  @IsInt()
  @Min(1)
  maxReservaMin!: number;
}
