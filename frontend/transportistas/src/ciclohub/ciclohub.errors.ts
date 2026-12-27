export type CicloHubError = {
  tipo: 'CICLOHUB_NO_DISPONIBLE' | 'CONSULTA_ESTACIONES_FALLIDA' | 'RESPUESTA_CICLOHUB_INVALIDA';
  mensaje: string;
};
