import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { DataService } from '../data/data.service';
import { Transportista } from '../data/models';

export interface RegisterDto {
  nombre?: string;
  email?: string;
  password?: string;
  passwordConfirm?: string;
}

export interface LoginDto {
  email?: string;
  password?: string;
}

export type TransportistaPublico = Omit<Transportista, 'password'>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_ROUNDS = 10;

@Injectable()
export class AuthService {
  constructor(private readonly data: DataService) {}

  validateRegister(dto: RegisterDto): string[] {
    const errors: string[] = [];
    const nombre = dto.nombre?.trim() ?? '';
    if (nombre.length < 3 || !nombre.includes(' ')) {
      errors.push('Indica tu nombre completo (nombre y apellidos).');
    }
    if (!EMAIL_PATTERN.test(dto.email?.trim() ?? '')) {
      errors.push('El email no tiene un formato válido.');
    }
    if ((dto.password ?? '').length < 8) {
      errors.push('La contraseña debe tener al menos 8 caracteres.');
    }
    if (dto.password !== dto.passwordConfirm) {
      errors.push('Las contraseñas no coinciden.');
    }
    return errors;
  }

  async register(dto: RegisterDto): Promise<TransportistaPublico> {
    const errors = this.validateRegister(dto);
    if (errors.length) {
      throw new BadRequestException(errors);
    }
    const email = (dto.email ?? '').trim().toLowerCase();
    if (await this.data.findTransportistaByEmail(email)) {
      throw new ConflictException('Ya existe un transportista con ese email.');
    }
    // Solo se guarda el hash de la contraseña, nunca el texto en claro.
    const password = await bcrypt.hash(dto.password ?? '', BCRYPT_ROUNDS);
    const creado = await this.data.createTransportista({
      nombre: (dto.nombre ?? '').trim().replace(/\s+/g, ' '),
      email,
      password,
      createdAt: new Date().toISOString(),
    });
    return this.toPublico(creado);
  }

  async login({ email = '', password = '' }: LoginDto): Promise<TransportistaPublico> {
    const transportista = await this.data.findTransportistaByEmail(email.trim().toLowerCase());
    // Mismo mensaje en ambos casos para no revelar qué emails están registrados.
    if (!transportista || !(await bcrypt.compare(password, transportista.password))) {
      throw new UnauthorizedException('Email o contraseña incorrectos.');
    }
    return this.toPublico(transportista);
  }

  private toPublico({ id, nombre, email, createdAt }: Transportista): TransportistaPublico {
    return { id, nombre, email, createdAt };
  }
}
