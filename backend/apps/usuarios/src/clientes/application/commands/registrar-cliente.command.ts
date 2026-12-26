import { Idioma } from '../../domain/enums/idioma';

/** Datos que envía el usuario junto con el código que le facilitó su gestor. */
export interface RegistrarClienteCommand {
  codigo: string;
  nombre: string;
  apellidos: string;
  email: string;
  password: string;
  telefono: string;
  fechaNacimiento: Date;
  idioma?: Idioma;
}
