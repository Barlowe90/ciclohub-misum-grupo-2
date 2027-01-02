/** Calcula los inicios de dia y semana para los limites de uso */
export const inicioDelDia = (fecha: Date): Date =>
  new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());

export const inicioDeLaSemana = (fecha: Date): Date => {
  const diasDesdeElLunes = (fecha.getDay() + 6) % 7;
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() - diasDesdeElLunes);
};
