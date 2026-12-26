import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { Repository } from 'typeorm';
import { PasswordHasher } from '../../../../shared/application/ports/password-hasher.port';
import { Email } from '../../../../shared/domain/value-objects/email';
import { AdministradorEntity } from './administrador.entity';

@Injectable()
export class AdministradorSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdministradorSeeder.name);

  constructor(
    @InjectRepository(AdministradorEntity)
    private readonly repositorio: Repository<AdministradorEntity>,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (process.env.ADMIN_SEED_ENABLED !== 'true') {
      return;
    }

    const email = process.env.ADMIN_EMAIL;
    const nombre = process.env.ADMIN_NOMBRE;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !nombre?.trim() || !password || password.length < 12) {
      throw new Error('Configuración del administrador inicial inválida');
    }

    const emailNormalizado = Email.crear(email).valor;

    const existente = await this.repositorio.findOneBy({
      email: emailNormalizado,
    });

    if (existente) {
      this.logger.log('El administrador inicial ya existe');
      return;
    }

    const passwordHash = await this.passwordHasher.hashear(password);

    await this.repositorio
      .createQueryBuilder()
      .insert()
      .into(AdministradorEntity)
      .values({
        id: randomUUID(),
        email: emailNormalizado,
        nombre: nombre.trim(),
        passwordHash,
        fechaAlta: new Date(),
      })
      .orIgnore()
      .execute();

    this.logger.log('Inicialización del administrador completada');
  }
}
