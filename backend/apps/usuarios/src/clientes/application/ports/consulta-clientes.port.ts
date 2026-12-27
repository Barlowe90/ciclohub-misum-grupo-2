import { EstadoUsuario } from '../../../shared/domain/enums/estado-usuario';
import { Idioma } from '../../domain/enums/idioma';

/** Datos que puede ver el gestor. Nunca incluye la contraseña ni su hash. */
export interface InformacionCliente {
  id: string;
  nombre: string;
  apellidos: string;
  email: string;
  telefono: string;
  /** Formato `YYYY-MM-DD`. */
  fechaNacimiento: string;
  idioma: Idioma;
  estado: EstadoUsuario;
  fechaAlta: Date;
  fechaBaja: Date | null;
}

/** Solo lectura. Exige siempre el gestor para no mezclar usuarios de otros. */
export abstract class ConsultaClientes {
  abstract listar(gestorId: string, busqueda?: string): Promise<InformacionCliente[]>;
  abstract buscarPorId(gestorId: string, clienteId: string): Promise<InformacionCliente | null>;
}
