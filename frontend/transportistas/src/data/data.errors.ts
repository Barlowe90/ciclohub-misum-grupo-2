export type DataError =
  | {
      tipo: 'SERVIDOR_DATOS_NO_DISPONIBLE';
      mensaje: string;
    }
  | {
      tipo: 'CONSULTA_INSCRIPCIONES_FALLIDA';
      mensaje: string;
    }
  | {
      tipo: 'CONSULTA_TRANSITO_FALLIDA';
      mensaje: string;
    }
  | {
      tipo: 'GUARDADO_TRANSITO_FALLIDO';
      mensaje: string;
    }
  | {
      tipo: 'GUARDADO_INSCRIPCION_FALLIDO';
      mensaje: string;
    }
  | {
      tipo: 'BORRADO_INSCRIPCION_FALLIDO';
      mensaje: string;
    };
