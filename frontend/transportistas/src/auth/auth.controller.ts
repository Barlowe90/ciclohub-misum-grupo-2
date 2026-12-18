import { Body, Controller, Get, HttpException, Post, Query, Render, Res } from '@nestjs/common';
import type { Response } from 'express';
import { httpErrorMessages } from '../common/filters/http-exception.filter';
import { AuthService, type RegisterDto } from './auth.service';

function errorMessages(error: unknown): string[] {
  if (error instanceof HttpException) {
    return httpErrorMessages(error);
  }
  throw error;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('registro')
  @Render('auth/register')
  showRegister(@Query('registrado') registered?: string) {
    return { title: 'Registro', registered: Boolean(registered) };
  }

  @Post('registro')
  async register(@Body() body: RegisterDto, @Res() res: Response): Promise<void> {
    try {
      await this.authService.register(body);
      return res.redirect('/auth/registro?registrado=1');
    } catch (error) {
      return res.status(400).render('auth/register', {
        title: 'Registro',
        errors: errorMessages(error),
        values: { nombre: body.nombre, email: body.email },
      });
    }
  }
}
