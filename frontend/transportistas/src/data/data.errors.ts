export type DataError =
  | {
      tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE';
      mensaje: string;
    }
  | {
      tipo: 'CONSULTA_INSCRIPCIONES_FALLIDA';
      mensaje: string;
    };
