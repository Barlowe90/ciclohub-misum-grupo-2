import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import { randomInt } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource, Repository } from 'typeorm';
import { GestorEntity } from '../src/gestores/infrastructure/out/persistence/gestor.entity';
import { SuscripcionEntity } from '../src/gestores/infrastructure/out/persistence/suscripcion.entity';
import { UsuariosModule } from '../src/usuarios.module';

const numero = randomInt(0, 9_999_998);

const generarCif = (valor: number): string => `P${valor.toString().padStart(7, '0')}A`;

const solicitud = {
  nombre: 'Ayuntamiento de prueba',
  cif: generarCif(numero),
  tipo: 'AYUNTAMIENTO',
  plan: 'BASICO',
  politicaUso: {
    limiteDiarioMin: 60,
    limiteSemanalMin: 180,
    maxReservaMin: 30,
  },
};

describe('Activar gestor (e2e)', () => {
  let app: INestApplication<App>;
  let gestores: Repository<GestorEntity>;
  let suscripciones: Repository<SuscripcionEntity>;
  let token: string;

  const gestoresCreados: GestorEntity[] = [];

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({
      imports: [UsuariosModule],
    }).compile();

    app = modulo.createNestApplication();
    await app.init();

    const dataSource = modulo.get(DataSource);

    gestores = dataSource.getRepository(GestorEntity);
    suscripciones = dataSource.getRepository(SuscripcionEntity);

    const jwtService = new JwtService({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: 3600 },
    });

    token = await jwtService.signAsync({
      sub: 'administrador-test',
      rol: 'ADMIN',
    });
  });

  afterAll(async () => {
    if (app) {
      try {
        await Promise.all(
          gestoresCreados.map(async (gestor) => {
            await gestores.delete(gestor.id);
            await suscripciones.delete(gestor.suscripcion.id);
          }),
        );
      } finally {
        await app.close();
      }
    }
  });

  it('persiste un gestor con una suscripción Básica', async () => {
    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send(solicitud)
      .expect(201);

    const gestor = await gestores.findOneOrFail({
      where: { cif: solicitud.cif },
      relations: { suscripcion: true },
    });

    gestoresCreados.push(gestor);

    expect(gestor.estado).toBe('ACTIVO');
    expect(gestor.suscripcion.plan).toBe('BASICO');
    expect(gestor.suscripcion.estado).toBe('ACTIVA');
    expect(gestor.suscripcion.fin).toBeNull();
    expect(gestor.limiteDiarioMin).toBe(60);
  });

  it('persiste un gestor con una suscripción Premium', async () => {
    const cif = generarCif(numero + 1);

    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...solicitud,
        cif,
        plan: 'PREMIUM',
      })
      .expect(201);

    const gestor = await gestores.findOneOrFail({
      where: { cif },
      relations: { suscripcion: true },
    });

    gestoresCreados.push(gestor);

    expect(gestor.estado).toBe('ACTIVO');
    expect(gestor.suscripcion.plan).toBe('PREMIUM');
    expect(gestor.suscripcion.estado).toBe('ACTIVA');
  });

  it('no persiste un gestor con plan inválido', async () => {
    const cif = generarCif(numero + 2);

    await request(app.getHttpServer())
      .post('/gestores/activar')
      .set('Authorization', `Bearer ${token}`)
      .send({
        ...solicitud,
        cif,
        plan: 'GOLD',
      })
      .expect(400);

    const gestor = await gestores.findOneBy({ cif });

    expect(gestor).toBeNull();
  });
});
