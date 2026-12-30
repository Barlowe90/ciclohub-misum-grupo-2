import { Injectable } from '@nestjs/common';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { aGestorConsultado, GestorConsultado } from './consultar-gestor.use-case';

@Injectable()
export class ListarGestoresUseCase {
  constructor(private readonly gestores: GestorRepository) {}

  async ejecutar(): Promise<GestorConsultado[]> {
    const gestores = await this.gestores.listar();

    return gestores.map(aGestorConsultado);
  }
}
