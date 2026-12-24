import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { PoliticaUsoDatos } from '../../domain/value-objects/politica-uso';

export interface CrearGestorCommand {
  nombre: string;
  cif: string;
  tipo: TipoGestor;
  politicaUso: PoliticaUsoDatos;
}
