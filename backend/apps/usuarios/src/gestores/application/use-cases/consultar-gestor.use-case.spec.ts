import { Gestor } from '../../domain/aggregates/gestor';
import { EstadoGestor } from '../../domain/enums/estado-gestor';
import { PlanSuscripcion } from '../../domain/enums/plan-suscripcion';
import { TipoGestor } from '../../domain/enums/tipo-gestor';
import { GestorNoEncontradoError } from '../../domain/errors/gestor.errors';
import { GestorRepository } from '../../domain/repositories/gestor.repository';
import { PoliticaUso } from '../../domain/value-objects/politica-uso';
import { ConsultarGestorUseCase } from './consultar-gestor.use-case';
import { ListarGestoresUseCase } from './listar-gestores.use-case';

const DATOS = {
  id: 'gestor-1',
  nombre: 'Ayuntamiento de Murcia',
  cif: 'P3003000A',
  tipo: TipoGestor.AYUNTAMIENTO,
  politicaUso: PoliticaUso.crear({ limiteDiarioMin: 60, limiteSemanalMin: 180, maxReservaMin: 30 }),
};

const pendiente = () => Gestor.registrar(DATOS);

const activo = () => {
  const gestor = pendiente();
  gestor.activar(PlanSuscripcion.PREMIUM, 'suscripcion-1', new Date());
  return gestor;
};

describe('Consulta de gestores', () => {
  const buscarPorId = jest.fn();
  const listar = jest.fn();
  const gestores = { buscarPorId, listar } as unknown as GestorRepository;

  it('devuelve los datos, el estado y el plan de un gestor', async () => {
    buscarPorId.mockResolvedValue(activo());

    const resultado = await new ConsultarGestorUseCase(gestores).ejecutar('gestor-1');

    expect(buscarPorId).toHaveBeenCalledWith('gestor-1');
    expect(resultado.isRight()).toBe(true);
    expect(resultado.value).toEqual({
      ...DATOS,
      estado: EstadoGestor.ACTIVO,
      plan: PlanSuscripcion.PREMIUM,
    });
  });

  it('devuelve un error si el gestor no existe', async () => {
    buscarPorId.mockResolvedValue(null);

    const resultado = await new ConsultarGestorUseCase(gestores).ejecutar('no-existe');

    expect(resultado.isLeft()).toBe(true);
    expect(resultado.value).toBeInstanceOf(GestorNoEncontradoError);
  });

  it('lista todos los gestores, sin plan si están pendientes', async () => {
    listar.mockResolvedValue([activo(), pendiente()]);

    const resultado = await new ListarGestoresUseCase(gestores).ejecutar();

    expect(resultado).toEqual([
      { ...DATOS, estado: EstadoGestor.ACTIVO, plan: PlanSuscripcion.PREMIUM },
      { ...DATOS, estado: EstadoGestor.PENDIENTE, plan: null },
    ]);
  });
});
